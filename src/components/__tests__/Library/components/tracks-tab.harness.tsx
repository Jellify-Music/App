import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { BaseItemKind, ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models'
import { createMaterialTopTabNavigator } from '../../../../screens/material-top-tabs'
import { JellifyDarkTheme } from '../../../theme'
import TracksTab from '../../../Library/components/tracks-tab'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import useLibraryStore from '../../../../stores/library'
import {
	libraryListId,
	useLibraryStartPage,
} from '../../../../api/queries/better-jellify/letter-index'

const SERVER = 'https://jellyfin.example'

const tracks = ['Abbey', 'Blue', 'Cherry'].map((Name, index) => ({
	Id: `track-${index}`,
	Name,
	SortName: Name.toLowerCase(),
	Type: BaseItemKind.Audio,
	Album: 'Album',
	AlbumArtist: 'Artist',
	ArtistItems: [{ Id: 'artist', Name: 'Artist' }],
	RunTimeTicks: 1_800_000_000,
}))

const Tab = createMaterialTopTabNavigator()

function Tabs() {
	return (
		<Tab.Navigator tabBar={() => <View layout={{ height: 1 }} />}>
			<Tab.Screen name='Tracks' component={TracksTab} />
		</Tab.Navigator>
	)
}

let requests: URLSearchParams[] = []
let letterIndexRequests: URLSearchParams[] = []
let infoRequests = 0
let infoAnswered = 0
// How long /BetterJellify/Info takes to answer, to show that nothing waits for it.
let infoDelayMs = 0
// What GET /BetterJellify/LetterIndex answers: letters, or undefined for a server without the plugin.
let letterIndex: { Letter: string; StartIndex: number; Count: number }[] | undefined
const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

beforeEach(() => {
	useLibraryStore.getState().setSortBy('tracks', ItemSortBy.Name)
	useLibraryStore.getState().setSortDescending('tracks', false)
	useLibraryStore.getState().setTracksFilters({
		isFavorites: undefined,
		isUnplayed: undefined,
		isDownloaded: undefined,
	})
})

afterEach(() => {
	infoDelayMs = 0
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useLibraryStartPage.getState().reset('tracks')
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	useLibraryStore.getState().setSortBy('tracks', ItemSortBy.Name)
	useLibraryStore.getState().setSortDescending('tracks', false)
	useLibraryStore.getState().setTracksFilters({
		isFavorites: undefined,
		isUnplayed: undefined,
		isDownloaded: undefined,
	})
})

async function renderTab() {
	requests = []
	letterIndexRequests = []
	infoRequests = 0
	infoAnswered = 0
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		const url = new URL(config.url!, config.baseURL ?? SERVER)
		for (const [key, value] of Object.entries(config.params ?? {}))
			url.searchParams.set(key, String(value))
		if (url.pathname === '/BetterJellify/Info') {
			infoRequests++
			if (infoDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, infoDelayMs))
			infoAnswered++
			if (!letterIndex)
				throw Object.assign(new Error('Request failed with status code 404'), {
					response: { status: 404 },
				})
			return {
				data: { Version: '0.2.0.0', Features: ['NewMusic', 'LetterIndex'] },
				status: 200,
				statusText: 'OK',
				headers: {},
				config,
			}
		}
		if (url.pathname === '/BetterJellify/LetterIndex') {
			letterIndexRequests.push(url.searchParams)
			if (!letterIndex)
				throw Object.assign(new Error('Request failed with status code 404'), {
					response: { status: 404 },
				})
			return {
				data: { TotalRecordCount: 2000, SortBy: 'Name', Letters: letterIndex },
				status: 200,
				statusText: 'OK',
				headers: {},
				config,
			}
		}
		requests.push(url.searchParams)
		return {
			data: { Items: tracks, TotalRecordCount: tracks.length },
			status: 200,
			statusText: 'OK',
			headers: {},
			config,
		}
	}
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
		'tracks',
		undefined,
		library.sortBy.tracks,
		library.sortDescending.tracks,
		library.filters.tracks,
	)
	useLibraryStartPage.getState().jump('tracks', listId, page)
}

const lastRequest = () =>
	requests.filter((params) => params.get('includeItemTypes') === 'Audio').at(-1)

describe('TracksTab', () => {
	it('requests audio sorted by name, ascending, 400 at a time', async () => {
		await renderTab()
		await waitFor(() => expect(lastRequest()?.get('sortBy')).toBe('Name'))
		const params = lastRequest()!
		expect(params.get('includeItemTypes')).toBe('Audio')
		expect(params.get('sortOrder')).toBe('Ascending')
		expect(params.get('startIndex')).toBe('0')
		expect(params.get('limit')).toBe('400')
		expect(params.get('filters')).toBeNull()
	})

	it('sends SortName as Name and filters favourites and unplayed', async () => {
		useLibraryStore.getState().setSortBy('tracks', ItemSortBy.SortName)
		useLibraryStore.getState().setSortDescending('tracks', true)
		useLibraryStore.getState().setTracksFilters({ isFavorites: true, isUnplayed: true })
		await renderTab()
		await waitFor(() =>
			expect(lastRequest()?.getAll('filters').join(',')).toBe('IsFavorite,IsUnplayed'),
		)
		expect(lastRequest()!.get('sortBy')).toBe('Name')
		expect(lastRequest()!.get('sortOrder')).toBe('Descending')
	})

	it('asks the server for the letter index and starts the list at the page a jump picks', async () => {
		letterIndex = [
			{ Letter: 'A', StartIndex: 0, Count: 900 },
			{ Letter: 'S', StartIndex: 1250, Count: 300 },
		]
		await renderTab()
		await waitFor(() => expect(letterIndexRequests.length).toBe(1))
		expect(infoRequests).toBe(1)
		const params = letterIndexRequests[0]!
		expect(params.get('includeItemTypes')).toBe('Audio')
		expect(params.get('sortBy')).toBe('Name')
		expect(params.get('userId')).toBe('user')
		await waitFor(() => expect(lastRequest()?.get('startIndex')).toBe('0'))

		// The jump's first request is for the page that holds S, not for the pages before it.
		const before = requests.length
		jumpToPage(3)
		await waitFor(() => expect(requests.length).toBeGreaterThan(before))
		const audioAfterJump = requests
			.slice(before)
			.filter((params) => params.get('includeItemTypes') === 'Audio')
		expect(audioAfterJump[0]?.get('startIndex')).toBe('1200')
	})

	it('loads the list as before, and never asks for the index, on a server without the plugin', async () => {
		letterIndex = undefined
		await renderTab()
		await waitFor(() => expect(infoRequests).toBe(1))
		await waitFor(() => expect(lastRequest()?.get('startIndex')).toBe('0'))
		expect(lastRequest()!.get('limit')).toBe('400')
		expect(letterIndexRequests.length).toBe(0)
	})

	it('loads another list from the top after a jump', async () => {
		letterIndex = [{ Letter: 'S', StartIndex: 1250, Count: 300 }]
		await renderTab()
		await waitFor(() => expect(lastRequest()?.get('startIndex')).toBe('0'))
		jumpToPage(3)
		await waitFor(() =>
			expect(requests.some((params) => params.get('startIndex') === '1200')).toBe(true),
		)

		const before = requests.length
		useLibraryStore.getState().setTracksFilters({ isFavorites: true })
		await waitFor(() =>
			expect(
				requests
					.slice(before)
					.some((params) => params.getAll('filters').includes('IsFavorite')),
			).toBe(true),
		)
		const favourites = requests
			.slice(before)
			.filter((params) => params.getAll('filters').includes('IsFavorite'))
		expect(favourites[0]!.get('startIndex')).toBe('0')
	})

	it('loads the list without waiting for the plugin check', async () => {
		letterIndex = [{ Letter: 'A', StartIndex: 0, Count: 3 }]
		infoDelayMs = 5000
		await renderTab()
		await waitFor(() => expect(lastRequest()?.get('startIndex')).toBe('0'))
		expect(infoRequests).toBe(1)
		expect(infoAnswered).toBe(0)
		expect(letterIndexRequests.length).toBe(0)
	})

	it('requests a flat list for runtime sort', async () => {
		useLibraryStore.getState().setSortBy('tracks', ItemSortBy.Runtime)
		await renderTab()
		await waitFor(() => expect(lastRequest()?.get('sortBy')).toBe('Runtime'))
	})
})
