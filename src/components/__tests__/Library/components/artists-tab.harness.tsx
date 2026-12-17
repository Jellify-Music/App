import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import ArtistsTab from '../../../Library/components/artists-tab'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../stores/auth'
import useLibraryStore from '../../../../stores/library'

const SERVER = 'https://jellyfin.example'

const artists = ['Abba', 'Beck', 'Cher'].map((Name, index) => ({
	Id: `artist-${index}`,
	Name,
	SortName: Name.toLowerCase(),
	Type: BaseItemKind.MusicArtist,
}))

let requests: URLSearchParams[] = []
const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

afterEach(() => {
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	useLibraryStore.getState().setSortDescending('artists', false)
	useLibraryStore.getState().setArtistsFilters({ isFavorites: undefined })
})

async function renderTab() {
	requests = []
	let view: ViewRef | null = null
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		const url = new URL(config.url!, config.baseURL ?? SERVER)
		if (config.method === 'get') requests.push(url.searchParams)
		return {
			data: { Items: artists, TotalRecordCount: artists.length },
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

describe('ArtistsTab', () => {
	it('requests album artists sorted by name, ascending, 400 at a time', async () => {
		const view = await renderTab()
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
		const params = requests[0]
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
		await waitFor(() => expect(requests.length).toBeGreaterThan(0))
		expect(requests[0].get('sortOrder')).toBe('Descending')
		expect(requests[0].get('isFavorite')).toBe('true')
	})
})
