import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	waitFor,
	cleanup,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import type { BaseItemDto, UserItemDataDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import jsxRuntime from 'react/jsx-runtime'
import { queryClient } from '../../api/client'
import { JellyfinInfo } from '../../api/info'
import AXIOS_INSTANCE from '../../configs/networking/axios.config'
import { storage } from '../../constants/storage'
import { QueryKeys } from '../../enums/query-keys'
import i18n from '../../i18n'
import type { QuickAction, SwipeAction } from '../../hooks/gestures/types'
import { loadNewQueue } from '../../player/queuing'
import useJellifyStore from '../../stores/auth'
import { usePlayerQueueStore } from '../../stores/player/queue'
import useAddToPlaylistSheetStore, { closeAddToPlaylistSheet } from '../../stores/add-to-playlist'

type SwipeProps = {
	id?: string
	disabled?: boolean
	leftAction?: SwipeAction
	leftActions?: QuickAction[]
	rightAction?: SwipeAction
	rightActions?: QuickAction[]
}

type Runtime = Record<'jsx' | 'jsxs', (...args: unknown[]) => unknown>

const runtime = jsxRuntime as unknown as Runtime
const originals = { jsx: runtime.jsx, jsxs: runtime.jsxs }
const swipeRows = new Map<string, SwipeProps>()

export const FIXTURE_ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
export const FIXTURE_SERVER = `http://${FIXTURE_ADDRESS}`

/** Records the props of every rendered swipeable row by its track id. */
export function recordSwipeRows() {
	swipeRows.clear()
	for (const name of ['jsx', 'jsxs'] as const) {
		const next = runtime[name]
		runtime[name] = (...args: unknown[]) => {
			const props = args[1] as SwipeProps | undefined
			if (
				typeof props?.id === 'string' &&
				(props.leftAction || props.leftActions || props.rightAction || props.rightActions)
			)
				swipeRows.set(props.id, props)
			return next(...args)
		}
	}
}

export function stopRecordingSwipeRows() {
	runtime.jsx = originals.jsx
	runtime.jsxs = originals.jsxs
	swipeRows.clear()
}

export const swipeRowOf = (id: string) => swipeRows.get(id)

/**
 * Resolves, when the cached favourite of `id` becomes `isFavorite`, with the row as rendered just
 * before: any row rendered after it reads the new value.
 */
const rowBeforeFavoriteCached = (id: string, isFavorite: boolean) =>
	new Promise<SwipeProps | undefined>((resolve) => {
		const unsubscribe = queryClient.getQueryCache().subscribe(({ type, query }) => {
			if (type !== 'updated' || query.queryKey[0] !== QueryKeys.UserData) return
			if (query.queryKey[2] !== id) return
			if ((query.state.data as UserItemDataDto | undefined)?.IsFavorite !== isFavorite) return
			unsubscribe()
			resolve(swipeRowOf(id))
		})
	})

type Get = (path: string) => Promise<Record<string, unknown>>

type Prepared = {
	open: () => Promise<BaseItemDto[]>
}

/**
 * The swipe quick actions of the track rows of a screen against the local fixture server: the
 * default left menu and right action, and what each of them does when triggered.
 */
export function swipeActionsSuite(
	screen: string,
	prepare: (get: Get, userId: string) => Promise<Prepared>,
) {
	describe(`${screen} swipe quick actions against the local fixture server`, () => {
		const previous = storage.getString('jellify-context-storage')
		const initialQueue = usePlayerQueueStore.getState()
		const requests: { method?: string; path: string }[] = []
		let interceptor = -1
		let accessToken = ''
		let userId = ''
		let prepared: Prepared
		let tracks: BaseItemDto[] = []

		const open = async () => {
			tracks = await prepared.open()
		}

		const get: Get = (path) =>
			fetch(`${FIXTURE_SERVER}${path}`, {
				headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
			}).then((response) => response.json()) as Promise<Record<string, unknown>>

		const serverIsFavorite = async (id: string) =>
			((await get(`/Users/${userId}/Items/${id}`)).UserData as { IsFavorite: boolean })
				.IsFavorite

		const rowOf = async (index: number) => {
			const id = tracks[index]!.Id!
			await waitFor(() => expect(swipeRowOf(id)).toBeDefined(), { timeout: 15000 })
			return swipeRowOf(id)!
		}

		const favoriteRequests = (id: string) =>
			requests.filter(({ path }) => path.endsWith(`FavoriteItems/${id}`))

		beforeAll(async () => {
			const api = JellyfinInfo.createApi(FIXTURE_SERVER, undefined, AXIOS_INSTANCE)
			const { data } = await getAuthenticationApi(api).authenticateUserByName({
				authenticateUserByName: { Username: 'demo', Pw: '' },
			})
			accessToken = data.AccessToken!
			userId = data.User!.Id!
			useJellifyStore.setState({
				server: { url: FIXTURE_SERVER, address: FIXTURE_ADDRESS },
				user: { id: userId, name: 'demo', accessToken },
				library: undefined,
			})
			prepared = await prepare(get, userId)
			interceptor = AXIOS_INSTANCE.interceptors.request.use((config) => {
				requests.push({
					method: config.method,
					path: new URL(config.url!, config.baseURL ?? FIXTURE_SERVER).pathname,
				})
				return config
			})
		})

		afterEach(async () => {
			stopRecordingSwipeRows()
			closeAddToPlaylistSheet()
			await TrackPlayer.pause()
			await cleanup()
			requests.length = 0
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

		it('gives rows the default favourite and playlist menu and a play later swipe', async () => {
			recordSwipeRows()
			await open()
			const row = await rowOf(0)

			expect(row.disabled).toBeFalsy()
			expect(row.leftAction).toBeUndefined()
			expect(row.rightActions).toBeUndefined()
			expect(
				row.leftActions!.map(({ label, icon, color }) => ({ label, icon, color })),
			).toEqual([
				{ label: i18n.t('swipe.toggleFavorite'), icon: 'heart', color: 'primary' },
				{ label: i18n.t('swipe.addToPlaylist'), icon: 'playlist-plus', color: 'color' },
			])
			expect(row.rightAction).toMatchObject({
				label: i18n.t('swipe.playLater'),
				icon: 'playlist-play',
				color: 'success',
			})
		})

		it('toggles the favourite from the first menu action and back', async () => {
			recordSwipeRows()
			await open()
			const track = tracks[0]!
			const initial = await serverIsFavorite(track.Id!)
			const toggled = rowBeforeFavoriteCached(track.Id!, !initial)

			;(await rowOf(0)).leftActions![0]!.onPress()
			await waitFor(async () => expect(await serverIsFavorite(track.Id!)).toBe(!initial), {
				timeout: 15000,
			})
			expect(favoriteRequests(track.Id!)[0]!.method).toBe(initial ? 'delete' : 'post')
			const stale = await toggled
			await waitFor(() => expect(swipeRowOf(track.Id!)).not.toBe(stale))

			;(await rowOf(0)).leftActions![0]!.onPress()
			await waitFor(async () => expect(await serverIsFavorite(track.Id!)).toBe(initial), {
				timeout: 15000,
			})
			expect(favoriteRequests(track.Id!)[1]!.method).toBe(initial ? 'post' : 'delete')
		})

		it('opens the add to playlist sheet for the track from the second menu action', async () => {
			recordSwipeRows()
			await open()

			;(await rowOf(1)).leftActions![1]!.onPress()
			const params = useAddToPlaylistSheetStore.getState().params
			expect(params?.tracks.map(({ Id }) => Id)).toEqual([tracks[1]!.Id])
		})

		it('appends the track to the queue from the play later swipe', async () => {
			recordSwipeRows()
			await open()
			await loadNewQueue({
				track: tracks[0]!,
				tracklist: [tracks[0]!],
				queue: 'Test',
				startPlayback: false,
			})

			await (await rowOf(2)).rightAction!.onTrigger()
			await TrackPlayer.pause()
			await waitFor(() =>
				expect(usePlayerQueueStore.getState().queue.map(({ id }) => id)).toEqual([
					tracks[0]!.Id,
					tracks[2]!.Id,
				]),
			)
		})
	})
}
