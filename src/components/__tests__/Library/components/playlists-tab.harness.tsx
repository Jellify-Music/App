import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { createMaterialTopTabNavigator } from '../../../../screens/material-top-tabs'
import { JellifyDarkTheme } from '../../../theme'
import PlaylistsTab from '../../../Library/components/playlists-tab'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'

const SERVER = 'https://jellyfin.example'

const playlists = ['Zed', 'Alpha', 'Mid'].map((Name, index) => ({
	Id: `playlist-${index}`,
	Name,
	SortName: Name.toLowerCase(),
	Path: '/config/data/playlists/' + Name,
	Type: BaseItemKind.Playlist,
}))

const Tab = createMaterialTopTabNavigator()

function Tabs() {
	return (
		<Tab.Navigator tabBar={() => <View layout={{ height: 1 }} />}>
			<Tab.Screen name='Playlists' component={PlaylistsTab} />
		</Tab.Navigator>
	)
}

let requests: URLSearchParams[] = []
const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
})

async function renderTab(items: typeof playlists) {
	requests = []
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		const url = new URL(config.url!, config.baseURL ?? SERVER)
		if (config.method === 'get') requests.push(url.searchParams)
		return {
			data: { Items: items, TotalRecordCount: items.length },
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

describe('PlaylistsTab', () => {
	it('requests the user playlists', async () => {
		await renderTab(playlists)
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
		expect(requests[0].get('includeItemTypes')).toBe('Playlist')
		expect(requests[0].get('userId')).toBe('user')
		expect(requests[0].getAll('sortBy')).toEqual(['DateLastContentAdded', 'SortName'])
		expect(requests[0].getAll('sortOrder')).toEqual(['Descending', 'Ascending'])
	})

	it('renders with no playlists', async () => {
		await renderTab([])
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
	})
})
