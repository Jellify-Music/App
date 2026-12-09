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
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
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
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		const url = new URL(config.url!, config.baseURL ?? SERVER)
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

	it('requests a flat list for runtime sort', async () => {
		useLibraryStore.getState().setSortBy('tracks', ItemSortBy.Runtime)
		await renderTab()
		await waitFor(() => expect(lastRequest()?.get('sortBy')).toBe('Runtime'))
	})
})
