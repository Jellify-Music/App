import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { BaseItemKind, ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models'
import { createMaterialTopTabNavigator } from '../../../../screens/material-top-tabs'
import { JellifyDarkTheme } from '../../../theme'
import AlbumsTab from '../../../Library/components/albums-tab'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import useLibraryStore from '../../../../stores/library'
import {
	libraryListId,
	useLibraryStartPage,
} from '../../../../api/queries/better-jellify/letter-index'
import { fakeServer, SERVER, type LetterIndexAnswer } from './better-jellify-server'

const albums = ['Abbey', 'Blue', 'Cherry'].map((Name, index) => ({
	Id: `album-${index}`,
	Name,
	SortName: Name.toLowerCase(),
	Type: BaseItemKind.MusicAlbum,
	AlbumArtist: 'Artist',
}))

const Tab = createMaterialTopTabNavigator()

function Tabs() {
	return (
		<Tab.Navigator tabBar={() => <View layout={{ height: 1 }} />}>
			<Tab.Screen name='Albums' component={AlbumsTab} />
		</Tab.Navigator>
	)
}

let server = fakeServer(albums)
const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useLibraryStartPage.getState().reset('albums')
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	useLibraryStore.getState().setSortBy('albums', ItemSortBy.Name)
	useLibraryStore.getState().setSortDescending('albums', false)
	useLibraryStore.getState().setAlbumsFilters({
		isFavorites: undefined,
		yearMin: undefined,
		yearMax: undefined,
	})
})

async function renderTab(letterIndex?: LetterIndexAnswer) {
	server = fakeServer(albums)
	server.letterIndex = letterIndex
	AXIOS_INSTANCE.defaults.adapter = server.adapter
	useJellifyStore.setState({
		server: { url: SERVER, address: 'jellyfin.example' },
		user: { id: 'user', name: 'demo', accessToken: 'token' },
	})
	await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<View layout={{ width: 360, height: 640 }}>
					<NavigationContainer theme={JellifyDarkTheme}>
						<Tabs />
					</NavigationContainer>
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
}

// Jumps the way the tab does, for the list it shows now.
function jumpToPage(page: number) {
	const library = useLibraryStore.getState()
	const listId = libraryListId(
		'albums',
		undefined,
		library.sortBy.albums,
		library.sortDescending.albums,
		library.filters.albums,
	)
	useLibraryStartPage.getState().jump('albums', listId, page)
}

describe('AlbumsTab', () => {
	it('requests albums sorted by name, ascending, 400 at a time', async () => {
		await renderTab()
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(0))
		const params = server.requests[0]
		expect(params.get('sortBy')).toBe('Name')
		expect(params.get('sortOrder')).toBe('Ascending')
		expect(params.get('startIndex')).toBe('0')
		expect(params.get('limit')).toBe('400')
		expect(params.get('includeItemTypes')).toBe('MusicAlbum')
	})

	it('requests a flat list for artist sort, descending', async () => {
		useLibraryStore.getState().setSortBy('albums', ItemSortBy.Artist)
		useLibraryStore.getState().setSortDescending('albums', true)
		await renderTab()
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(0))
		expect(server.requests[0].get('sortBy')).toBe('Artist')
		expect(server.requests[0].get('sortOrder')).toBe('Descending')
	})

	it('sends the year range as an explicit list', async () => {
		useLibraryStore.getState().setAlbumsFilters({ yearMin: 1990, yearMax: 1992 })
		await renderTab()
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(0))
		expect(server.requests[0].getAll('years').join(',')).toBe('1990,1991,1992')
	})

	it('asks the server for the albums letter index and starts the list at the page a jump picks', async () => {
		useLibraryStore.getState().setSortBy('albums', ItemSortBy.SortName)
		useLibraryStore.getState().setAlbumsFilters({ isFavorites: true })
		await renderTab([
			{ Letter: 'A', StartIndex: 0, Count: 900 },
			{ Letter: 'S', StartIndex: 1250, Count: 300 },
		])
		await waitFor(() => expect(server.letterIndexRequests.length).toBe(1))
		const params = server.letterIndexRequests[0]!
		expect(params.get('includeItemTypes')).toBe('MusicAlbum')
		expect(params.get('sortBy')).toBe('SortName')
		expect(params.get('isFavorite')).toBe('true')
		await waitFor(() => expect(server.requests[0]?.get('startIndex')).toBe('0'))

		// The jump's first request is for the page that holds S, not for the pages before it.
		const before = server.requests.length
		jumpToPage(3)
		await waitFor(() => expect(server.requests.length).toBeGreaterThan(before))
		expect(server.requests[before]!.get('startIndex')).toBe('1200')
		expect(server.requests[before]!.get('sortBy')).toBe('SortName')
	})

	it('never asks for the index when the list is sorted by something else', async () => {
		useLibraryStore.getState().setSortBy('albums', ItemSortBy.Album)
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
