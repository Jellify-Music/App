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
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import jsxRuntime from 'react/jsx-runtime'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { BaseStackScreens } from '../../../screens/base-stack'
import { queryClient } from '../../../api/client'
import { JellyfinInfo } from '../../../api/info'
import InstantMixQueryKey from '../../../api/queries/instant-mix/keys'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../../stores/auth'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { themes } from '../../../theme'
import MixTrackListHeader from '../../InstantMix/header'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>
type RecordedProps = {
	id?: string
	onPress?: () => Promise<void>
	refreshControl?: { refreshing: boolean; onRefresh: () => void; tintColor: string }
	ListHeaderComponent?: { type?: unknown }
}

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const rows = new Map<string, RecordedProps>()
let refreshControl: RecordedProps['refreshControl']

function recordList() {
	rows.clear()
	refreshControl = undefined
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as RecordedProps | undefined
			if (props?.id && props.onPress) rows.set(props.id, props)
			if (props?.ListHeaderComponent?.type === MixTrackListHeader)
				refreshControl = props.refreshControl
			return next(...args)
		}
	}
}

function stopRecordingList() {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	rows.clear()
	refreshControl = undefined
}

describe('Instant Mix screen against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	let interceptor = -1
	let requests: URL[] = []
	let userId = ''
	let album: BaseItemDto

	const currentRouteName = () =>
		navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

	const mixRequests = () =>
		requests.filter((url) => url.pathname === `/Items/${album.Id}/InstantMix`)

	const mixData = () => queryClient.getQueryData<BaseItemDto[]>(InstantMixQueryKey(album))

	async function openMix() {
		await render(
			<QueryClientProvider client={queryClient}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 10000 })
		navigationRef.dispatch(CommonActions.navigate('InstantMix', { item: album }))
		await waitFor(() => expect(currentRouteName()).toBe('InstantMix'))
	}

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const accessToken = data.AccessToken!
		userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const albums = (await fetch(
			`${SERVER}/Users/${userId}/Items?IncludeItemTypes=MusicAlbum&Recursive=true&SortBy=SortName&Limit=1`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		).then((response) => response.json())) as unknown as { Items: BaseItemDto[] }
		album = albums.Items[0]!

		interceptor = AXIOS_INSTANCE.interceptors.request.use((config) => {
			requests.push(new URL(config.url!, config.baseURL ?? SERVER))
			return config
		})
	})

	afterEach(async () => {
		stopRecordingList()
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

	it('titles the route with the item name, falling back to its original title and Untitled', () => {
		const title = (item: BaseItemDto) =>
			BaseStackScreens.InstantMix.options({
				route: { key: 'mix', name: 'InstantMix', params: { item } },
			}).title
		expect(title({ Name: 'Abbey Road', OriginalTitle: 'Original' })).toBe('Abbey Road Mix')
		expect(title({ OriginalTitle: 'Original' })).toBe('Original Mix')
		expect(title({})).toBe('Untitled Mix')
	})

	it('requests a mix of 50 items with user data for the item', async () => {
		expect(album).toBeDefined()
		await openMix()

		await waitFor(
			() => {
				const [mix] = mixRequests()
				expect(mix).toBeDefined()
				expect(mix!.searchParams.get('userId')).toBe(userId)
				expect(mix!.searchParams.get('limit')).toBe('50')
				expect(mix!.searchParams.get('enableUserData')).toBe('true')
			},
			{ timeout: 15000 },
		)
		await waitFor(() => expect(mixData()!.length).toBeGreaterThan(0), { timeout: 15000 })
	})

	it('queues the mix from the tapped row at its index as Instant Mix', async () => {
		recordList()
		await openMix()

		const mix = await waitFor(
			() => {
				const data = mixData()
				expect(data!.length).toBeGreaterThan(2)
				expect(rows.get(data![2]!.Id!)).toBeDefined()
				return data!
			},
			{ timeout: 15000 },
		)
		await rows.get(mix[2]!.Id!)!.onPress!()
		await TrackPlayer.pause()

		const state = usePlayerQueueStore.getState()
		expect(state.queue.map(({ id }) => id)).toEqual(mix.map(({ Id }) => Id))
		expect(state.currentIndex).toBe(2)
		expect(state.queueRef).toBe('Instant Mix')
		expect(state.shuffled).toBe(false)
	})

	it('refetches the mix on pull to refresh with the success tint', async () => {
		recordList()
		await openMix()

		await waitFor(
			() => {
				expect(mixRequests()).toHaveLength(1)
				expect(refreshControl?.refreshing).toBe(false)
			},
			{ timeout: 15000 },
		)
		expect(Object.values(themes).map(({ success }) => success)).toContain(
			refreshControl!.tintColor,
		)

		refreshControl!.onRefresh()
		await waitFor(() => expect(mixRequests()).toHaveLength(2), { timeout: 15000 })
	}, 30000)
})
