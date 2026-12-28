import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import useJellifyStore from '../../../stores/auth'
import {
	hasTestID,
	hasText,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const SERVER = 'https://jellyfin.example'

const stations = ['104.3 The Score', 'Jazz FM'].map((Name, index) => ({
	Id: `station-${index}`,
	Name,
	Type: BaseItemKind.TvChannel,
	ChannelType: 'Radio',
}))

const genres = ['Jazz', 'Rock'].map((Name, index) => ({
	Id: `genre-${index}`,
	Name,
	Type: BaseItemKind.MusicGenre,
}))

const genreTracks = [
	{ Id: 'track-0', Name: 'So What', Type: BaseItemKind.Audio, AlbumArtist: 'Miles Davis' },
]

const defaultAdapter = AXIOS_INSTANCE.defaults.adapter

/** The requests the app sent, by path */
let requests: URL[] = []

/** Long enough for a stack push to finish animating in */
const settle = () => new Promise((resolve) => setTimeout(resolve, 600))

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

function requestsTo(path: string) {
	return requests.filter(({ pathname }) => pathname.endsWith(path))
}

/** Answers the Live TV, genre and genre track requests; every other list comes back empty. */
function stubServer(radios: typeof stations) {
	requests = []
	AXIOS_INSTANCE.defaults.adapter = async (config) => {
		const url = new URL(config.url!, config.baseURL ?? SERVER)
		requests.push(url)
		const items = url.pathname.endsWith('/LiveTv/Channels')
			? radios
			: url.pathname.endsWith('/Genres')
				? genres
				: url.pathname.endsWith('/Items') && url.searchParams.get('genreIds')
					? genreTracks
					: []
		return {
			data: { Items: items, TotalRecordCount: items.length },
			status: 200,
			statusText: 'OK',
			headers: {},
			config,
		}
	}
}

async function renderLibrary(radios: typeof stations) {
	stubServer(radios)
	useJellifyStore.setState({
		server: { url: SERVER, address: 'jellyfin.example' },
		user: { id: 'user', name: 'demo', accessToken: 'token' },
		library: { musicLibraryId: 'music' },
	})
	recordPresses()
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('LibraryScreen'))
}

afterEach(() => {
	stopRecordingPresses()
	AXIOS_INSTANCE.defaults.adapter = defaultAdapter
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
})

describe('Library Radios', () => {
	it("asks the server for the user's radio channels", async () => {
		await renderLibrary(stations)
		await waitFor(() => expect(requestsTo('/LiveTv/Channels').length).toBeGreaterThan(0))
		const [request] = requestsTo('/LiveTv/Channels')
		expect(request.searchParams.get('type')).toBe('Radio')
		expect(request.searchParams.get('userId')).toBe('user')
	})

	it('shows the Radios row when the server has stations', async () => {
		await renderLibrary(stations)
		await waitFor(() => expect(hasTestID('library-nav-radios')).toBe(true))
	})

	it('hides the Radios row when the server has no stations', async () => {
		await renderLibrary([])
		await waitFor(() => expect(requestsTo('/LiveTv/Channels').length).toBeGreaterThan(0))
		await waitFor(() => expect(hasTestID('library-nav-genres')).toBe(true))
		expect(hasTestID('library-nav-radios')).toBe(false)
	})

	it('lists each station as an item row', async () => {
		await renderLibrary(stations)
		await waitFor(() => expect(hasTestID('library-nav-radios')).toBe(true))
		pressTestID('library-nav-radios')
		await waitFor(() => expect(currentRouteName()).toBe('Radios'))
		await waitFor(() => expect(hasTestID('tvchannel-item-0')).toBe(true))
		expect(hasTestID('tvchannel-item-1')).toBe(true)
		expect(hasText('104.3 The Score')).toBe(true)
		expect(hasText('Jazz FM')).toBe(true)
	})
})

describe('Library Genres', () => {
	it('lists the genres and opens a genre on its tracks', async () => {
		await renderLibrary([])
		await waitFor(() => expect(hasTestID('library-nav-genres')).toBe(true))
		pressTestID('library-nav-genres')
		await waitFor(() => expect(currentRouteName()).toBe('Genres'))
		await waitFor(() => expect(hasTestID('musicgenre-item-0')).toBe(true))
		expect(hasText('Rock')).toBe(true)

		// The stack drops a push that arrives while the Genres push is still animating in
		await settle()
		pressTestID('musicgenre-item-0')
		await waitFor(() => expect(currentRouteName()).toBe('Genre'))
		expect(navigationRef.getCurrentRoute()?.params).toEqual({ genre: genres[0] })
		await waitFor(() =>
			expect(
				requestsTo('/Items').some((r) => r.searchParams.get('genreIds') === 'genre-0'),
			).toBe(true),
		)
		await waitFor(() => expect(hasText('So What')).toBe(true))
	})
})
