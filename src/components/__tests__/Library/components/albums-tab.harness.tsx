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

const SERVER = 'https://jellyfin.example'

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

let requests: URLSearchParams[] = []
const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	useLibraryStore.getState().setSortBy('albums', ItemSortBy.Name)
	useLibraryStore.getState().setSortDescending('albums', false)
	useLibraryStore.getState().setAlbumsFilters({ yearMin: undefined, yearMax: undefined })
})

async function renderTab() {
	requests = []
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		const url = new URL(config.url!, config.baseURL ?? SERVER)
		if (config.method === 'get') requests.push(url.searchParams)
		return {
			data: { Items: albums, TotalRecordCount: albums.length },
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

describe('AlbumsTab', () => {
	it('requests albums sorted by name, ascending, 400 at a time', async () => {
		await renderTab()
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
		const params = requests[0]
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
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
		expect(requests[0].get('sortBy')).toBe('Artist')
		expect(requests[0].get('sortOrder')).toBe('Descending')
	})

	it('sends the year range as an explicit list', async () => {
		useLibraryStore.getState().setAlbumsFilters({ yearMin: 1990, yearMax: 1992 })
		await renderTab()
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
		expect(requests[0].getAll('years').join(',')).toBe('1990,1991,1992')
	})
})
