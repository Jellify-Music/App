import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import jsxRuntime from 'react/jsx-runtime'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { JellyfinInfo } from '../../../api/info'
import { PlaylistTracksQueryKey } from '../../../api/queries/playlist/keys'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../../stores/auth'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { PlaylistProvider } from '../../../providers/Playlist'
import { PlaylistHeaderRight } from '../../Playlist'
import {
	press,
	pressNested,
	recognizerOfIcon,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>
type RowProps = { testID?: string; onPress?: () => Promise<void> }

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const rows = new Map<string, RowProps>()

function recordRows() {
	rows.clear()
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as RowProps | undefined
			if (props?.testID?.startsWith('playlist-track-') && props.onPress)
				rows.set(props.testID, props)
			return next(...args)
		}
	}
}

function stopRecordingRows() {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	rows.clear()
}

describe('Playlist screen against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	let interceptor = -1
	let requests: URL[] = []
	let accessToken = ''
	let playlist: BaseItemDto
	let playlistTracks: BaseItemDto[] = []

	const getJson = async <T,>(path: string) =>
		(await fetch(`${SERVER}${path}`, {
			headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
		}).then((response) => response.json())) as unknown as T

	const currentRouteName = () =>
		navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

	const playlistItemRequests = () =>
		requests.filter((url) => url.pathname === `/Playlists/${playlist.Id}/Items`)

	async function openPlaylist() {
		await render(
			<QueryClientProvider client={queryClient}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 10000 })
		navigationRef.dispatch(CommonActions.navigate('Playlist', { playlist, canEdit: true }))
		await waitFor(() => expect(currentRouteName()).toBe('Playlist'))
	}

	const queuedIds = () => usePlayerQueueStore.getState().queue.map(({ id }) => id)

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		const userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const playlists = await getJson<{ Items: BaseItemDto[] }>(
			`/Users/${userId}/Items?IncludeItemTypes=Playlist&Recursive=true`,
		)
		for (const candidate of playlists.Items) {
			const items = await getJson<{ Items: BaseItemDto[] }>(
				`/Playlists/${candidate.Id}/Items?userId=${userId}`,
			)
			if (items.Items.length >= 4) {
				playlist = candidate
				playlistTracks = items.Items
				break
			}
		}

		interceptor = AXIOS_INSTANCE.interceptors.request.use((config) => {
			requests.push(new URL(config.url!, config.baseURL ?? SERVER))
			return config
		})
	})

	afterEach(async () => {
		stopRecordingRows()
		stopRecordingPresses()
		await TrackPlayer.pause()
		requests = []
		queryClient.clear()
	})

	afterAll(async () => {
		AXIOS_INSTANCE.interceptors.request.eject(interceptor)
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		usePlayerQueueStore.setState(initialQueue, true)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('requests the playlist items in pages of 400', async () => {
		expect(playlist).toBeDefined()
		await openPlaylist()

		await waitFor(
			() => {
				const [items] = playlistItemRequests()
				expect(items).toBeDefined()
				expect(items!.searchParams.get('startIndex')).toBe('0')
				expect(items!.searchParams.get('limit')).toBe('400')
			},
			{ timeout: 15000 },
		)
		await waitFor(
			() =>
				expect(
					queryClient
						.getQueryData<BaseItemDto[]>(PlaylistTracksQueryKey(playlist))
						?.map(({ Id }) => Id),
				).toEqual(playlistTracks.map(({ Id }) => Id)),
			{ timeout: 15000 },
		)
	})

	it('refetches cached tracks on every open', async () => {
		queryClient.setQueryData(PlaylistTracksQueryKey(playlist), playlistTracks)
		await openPlaylist()

		await waitFor(() => expect(playlistItemRequests()).toHaveLength(1), { timeout: 15000 })
	})

	it('queues the playlist from the tapped row at its index', async () => {
		recordRows()
		await openPlaylist()

		await waitFor(() => expect(rows.get('playlist-track-2')).toBeDefined(), {
			timeout: 15000,
		})
		await rows.get('playlist-track-2')!.onPress!()
		await TrackPlayer.pause()

		const state = usePlayerQueueStore.getState()
		expect(queuedIds()).toEqual(playlistTracks.map(({ Id }) => Id))
		expect(state.currentIndex).toBe(2)
		expect(state.queueRef).toEqual(playlist)
		expect(state.shuffled).toBe(false)
	})

	it('plays the playlist from the first track with Play and shuffles it with Shuffle', async () => {
		recordPresses()
		recordRows()
		await openPlaylist()
		await waitFor(() => expect(rows.get('playlist-track-0')).toBeDefined(), {
			timeout: 15000,
		})
		press('Play')
		await waitFor(() => expect(usePlayerQueueStore.getState().currentIndex).toBe(0), {
			timeout: 15000,
		})
		await TrackPlayer.pause()

		expect(queuedIds()).toEqual(playlistTracks.map(({ Id }) => Id))
		expect(usePlayerQueueStore.getState().shuffled).toBe(false)

		pressNested(recognizerOfIcon('shuffle'))
		await waitFor(() => expect(usePlayerQueueStore.getState().shuffled).toBe(true), {
			timeout: 15000,
		})
		await TrackPlayer.pause()

		const shuffled = usePlayerQueueStore.getState()
		expect(shuffled.queue[shuffled.currentIndex!]!.id).toBe(playlistTracks[0]!.Id)
		expect([...queuedIds()].sort()).toEqual(playlistTracks.map(({ Id }) => Id!).sort())
	})

	async function headerRightWidth(canEdit: boolean) {
		let view: ViewRef | null = null
		await render(
			<ThemeProvider>
				<QueryClientProvider client={queryClient}>
					<PlaylistProvider playlist={playlist} canEdit={canEdit}>
						<View
							ref={(node) => {
								view = node
							}}
							layout={{ flexDirection: 'row', alignSelf: 'flex-start' }}>
							<PlaylistHeaderRight />
						</View>
					</PlaylistProvider>
				</QueryClientProvider>
			</ThemeProvider>,
		)
		await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
		return view!.getFrame().width
	}

	it('shows the edit icon in the header-right controls only when the playlist can be edited', async () => {
		const readOnly = await headerRightWidth(false)
		const editable = await headerRightWidth(true)
		expect(editable).toBeGreaterThan(readOnly)
	})
})
