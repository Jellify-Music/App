import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import ArtistsTab from '../../../Library/components/artists-tab'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import useLibraryStore from '../../../../stores/library'
import {
	libraryListId,
	useLibraryStartPage,
} from '../../../../api/queries/better-jellify/letter-index'
import { fakeServer, SERVER, type LetterIndexAnswer } from './better-jellify-server'

const artists = ['Abba', 'Beck', 'Cher'].map((Name, index) => ({
	Id: `artist-${index}`,
	Name,
	SortName: Name.toLowerCase(),
	Type: BaseItemKind.MusicArtist,
}))

let server = fakeServer(artists)
const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useLibraryStartPage.getState().reset('artists')
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	useLibraryStore.getState().setSortDescending('artists', false)
	useLibraryStore.getState().setArtistsFilters({ isFavorites: undefined })
})

async function renderTab(letterIndex?: LetterIndexAnswer) {
	server = fakeServer(artists)
	server.letterIndex = letterIndex
	let view: ViewRef | null = null
	AXIOS_INSTANCE.defaults.adapter = server.adapter
	useJellifyStore.setState({
		server: { url: SERVER, address: 'jellyfin.example' },
		user: { id: 'user', name: 'demo', accessToken: 'token' },
	})
	await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<View
					ref={(node) => {
						view = node
					}}
					layout={{ width: 360, height: 640 }}>
					<ArtistsTab />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	return view as unknown as ViewRef
}

// Jumps the way the tab does, for the list it shows now.
function jumpToPage(page: number) {
	const library = useLibraryStore.getState()
	const listId = libraryListId(
		'artists',
		undefined,
		'SortName',
		library.sortDescending.artists,
		library.filters.artists,
	)
	useLibraryStartPage.getState().jump('artists', listId, page)
}

describe('ArtistsTab', () => {
	it('requests album artists sorted by name, ascending, 400 at a time', async () => {
		const view = await renderTab()
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(0))
		const params = server.requests[0]
		expect(params.get('sortBy')).toBe('SortName')
		expect(params.get('sortOrder')).toBe('Ascending')
		expect(params.get('startIndex')).toBe('0')
		expect(params.get('limit')).toBe('400')
		expect(params.get('isFavorite')).toBeNull()
		await waitFor(() => expect(view.getFrame().height).toBeGreaterThan(0))
	})

	it('requests descending order and the favourites filter', async () => {
		useLibraryStore.getState().setSortDescending('artists', true)
		useLibraryStore.getState().setArtistsFilters({ isFavorites: true })
		await renderTab()
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(0))
		expect(server.requests[0].get('sortOrder')).toBe('Descending')
		expect(server.requests[0].get('isFavorite')).toBe('true')
	})

	it('asks the server for the album artists letter index and starts the list at the page a jump picks', async () => {
		await renderTab([
			{ Letter: 'A', StartIndex: 0, Count: 500 },
			{ Letter: 'S', StartIndex: 850, Count: 100 },
		])
		await waitFor(() => expect(server.letterIndexRequests.length).toBe(1))
		const params = server.letterIndexRequests[0]!
		expect(params.get('includeItemTypes')).toBe('MusicArtist')
		expect(params.get('sortBy')).toBe('SortName')
		expect(params.get('isFavorite')).toBeNull()
		await waitFor(() => expect(server.requests[0]?.get('startIndex')).toBe('0'))

		// The jump's first request is for the page that holds S, not for the pages before it.
		const before = server.requests.length
		jumpToPage(2)
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(before))
		expect(server.paths[before]).toBe('/Artists/AlbumArtists')
		expect(server.requests[before]!.get('startIndex')).toBe('800')
	})

	it('never asks for the index when the list is descending', async () => {
		useLibraryStore.getState().setSortDescending('artists', true)
		await renderTab([{ Letter: 'A', StartIndex: 0, Count: 3 }])
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(0))
		await waitFor(() => expect(server.infoRequests).toBe(1))
		expect(server.letterIndexRequests.length).toBe(0)
	})

	it('loads the list as before, and never asks for the index, on a server without the plugin', async () => {
		await renderTab(undefined)
		await waitFor(() => expect(server.infoRequests).toBe(1))
		await waitFor(() => expect(server.requests[0]?.get('startIndex')).toBe('0'))
		expect(server.letterIndexRequests.length).toBe(0)
	})
})
