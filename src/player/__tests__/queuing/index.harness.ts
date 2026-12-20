import '../../../__tests__/support/app-setup'
import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { PlayerQueue, type TrackItem, TrackPlayer } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import useJellifyStore from '../../../stores/auth'
import { storage } from '../../../constants/storage'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { addToQueue, loadNewQueue, removeItemFromQueue } from '../../queuing'
import reorderQueue from '../../queuing/reorder'
import { QueuingType } from '../../../enums/queuing-type'
import resetQueue from '../../queuing/reset'
import { AA_PLAYLIST_NAME_PREFIX } from '../../../services/auto/android-auto'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const until = async <T>(read: () => T | Promise<T>, expected: T) => {
	const end = Date.now() + 2000
	let value = await read()
	while (JSON.stringify(value) !== JSON.stringify(expected) && Date.now() < end) {
		await wait(100)
		value = await read()
	}
	return value
}
const storeOrder = () => usePlayerQueueStore.getState().queue.map((t) => t.id)
const playlistOrder = () =>
	PlayerQueue.getPlaylist(PlayerQueue.getCurrentPlaylistId()!)?.tracks.map((t) => t.id)
const nativeOrder = async () => (await TrackPlayer.getActualQueue()).map((t) => t.id)
const nativeCurrent = async () => (await TrackPlayer.getState()).currentTrack?.id

const startThenPause = async () => {
	const playable: TrackItem[] = (await TrackPlayer.getActualQueue()).map((track) => ({
		...track,
		url: `${SERVER}/Audio/${track.id}/stream?static=true`,
	}))
	await TrackPlayer.updateTracks(playable)
	await TrackPlayer.play()
	const end = Date.now() + 20000
	let reached = (await TrackPlayer.getState()).currentState
	while (reached !== 'playing' && Date.now() < end) {
		await wait(250)
		reached = (await TrackPlayer.getState()).currentState
	}
	await TrackPlayer.pause()
	return reached
}

describe('queuing against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	let tracks: BaseItemDto[] = []
	let accessToken = ''
	const created: string[] = []

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: data.User!.Id!, name: 'demo', accessToken },
			library: undefined,
		})
		const response = await fetch(
			`${SERVER}/Items?userId=${data.User!.Id}&IncludeItemTypes=Audio&Recursive=true&Limit=60`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		)
		tracks = ((await response.json()) as { Items: BaseItemDto[] }).Items.filter(
			(item) => item.Container === 'mp3',
		).slice(0, 6)
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		for (const id of created) await PlayerQueue.deletePlaylist(id).catch(() => undefined)
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		usePlayerQueueStore.setState(initialQueue, true)
	})

	it('loads the whole list, starts at the requested index and sends auth headers', async () => {
		expect(tracks.length).toBeGreaterThan(2)
		await loadNewQueue({
			track: tracks[2],
			index: 2,
			tracklist: tracks,
			queue: 'Library',
			startPlayback: false,
		})

		const playlistId = PlayerQueue.getCurrentPlaylistId()
		expect(playlistId).not.toBeNull()
		const playlist = PlayerQueue.getPlaylist(playlistId!)!
		expect(playlist.tracks.map((t) => t.id)).toEqual(tracks.map((t) => t.Id!))

		const state = usePlayerQueueStore.getState()
		expect(state.queue.map((t) => t.id)).toEqual(tracks.map((t) => t.Id!))
		expect(state.currentIndex).toBe(2)
		expect(state.queueRef).toBe('Library')
		expect(state.shuffled).toBe(false)
		expect(state.unShuffledQueue).toHaveLength(tracks.length)
		expect(
			(state.queue[2].extraPayload as { headers?: { AUTHORIZATION: string } }).headers,
		).toEqual({ AUTHORIZATION: accessToken })
	})

	it('replaces the previous playlists but keeps Android Auto folders', async () => {
		const aa = await PlayerQueue.createPlaylist(`${AA_PLAYLIST_NAME_PREFIX}Harness`)
		const other = await PlayerQueue.createPlaylist('harness-other')
		created.push(aa, other)

		await loadNewQueue({ track: tracks[0], tracklist: tracks, queue: 'Library' })

		const names = PlayerQueue.getAllPlaylists().map((p) => p.id)
		expect(names).toContain(aa)
		expect(names).not.toContain(other)
		expect(PlayerQueue.getCurrentPlaylistId()).not.toBe(aa)
	})

	it('keeps the starting track first when shuffled and resets on demand', async () => {
		await loadNewQueue({
			track: tracks[3],
			index: 3,
			tracklist: tracks,
			queue: 'Library',
			shuffled: true,
		})
		const state = usePlayerQueueStore.getState()
		expect(state.shuffled).toBe(true)
		expect(state.queue[state.currentIndex!].id).toBe(tracks[3].Id!)
		expect(state.unShuffledQueue.map((t) => t.id)).toEqual(tracks.map((t) => t.Id!))

		resetQueue()

		const reset = usePlayerQueueStore.getState()
		expect(reset.queue).toEqual([])
		expect(reset.currentIndex).toBeUndefined()
		expect(reset.queueRef).toBe('Recently Played')
		expect(PlayerQueue.getCurrentPlaylistId()).not.toBeNull()
	})

	it('adds tracks with Play Next and Play Later in the native queue order', async () => {
		const ids = (list: BaseItemDto[]) => list.map((t) => t.Id!)
		const nativeOrder = async () => (await TrackPlayer.getActualQueue()).map((t) => t.id)

		await loadNewQueue({
			track: tracks[0],
			tracklist: [tracks[0], tracks[1]],
			queue: 'Queue',
		})
		expect(await nativeOrder()).toEqual(ids([tracks[0], tracks[1]]))
		expect(usePlayerQueueStore.getState().currentIndex).toBe(0)

		await addToQueue({ tracks: [tracks[5]], queuingType: QueuingType.PlayNext })
		expect(await nativeOrder()).toEqual(ids([tracks[0], tracks[5], tracks[1]]))

		await addToQueue({ tracks: [tracks[1]], queuingType: QueuingType.PlayNext })
		expect(await nativeOrder()).toEqual(ids([tracks[0], tracks[1], tracks[5]]))

		await addToQueue({
			tracks: [tracks[2], tracks[3], tracks[1]],
			queuingType: QueuingType.PlayLater,
		})
		const expected = ids([tracks[0], tracks[1], tracks[5], tracks[2], tracks[3]])
		expect(await nativeOrder()).toEqual(expected)

		const state = usePlayerQueueStore.getState()
		expect(state.queue.map((t) => t.id)).toEqual(expected)
		expect(state.currentIndex).toBe(0)
		const playlist = PlayerQueue.getPlaylist(PlayerQueue.getCurrentPlaylistId()!)!
		expect(playlist.tracks.map((t) => t.id)).toEqual(expected)
	})

	it('moves and removes queue items around the current track', async () => {
		const o = tracks.map((t) => t.Id!)
		expect(o).toHaveLength(6)
		await loadNewQueue({
			track: tracks[2],
			index: 2,
			tracklist: tracks,
			queue: 'Library',
			startPlayback: false,
		})
		expect(await startThenPause()).toBe('playing')
		expect(await nativeCurrent()).toBe(o[2])

		const check = async (step: string, expected: string[], currentIndex: number) => {
			const state = usePlayerQueueStore.getState()
			expect({ step, order: storeOrder() }).toEqual({ step, order: expected })
			expect({ step, currentIndex: state.currentIndex }).toEqual({ step, currentIndex })
			expect({ step, id: state.queue[currentIndex].id }).toEqual({ step, id: o[2] })
			expect({ step, order: await until(playlistOrder, expected) }).toEqual({
				step,
				order: expected,
			})
			expect({ step, order: await until(nativeOrder, expected) }).toEqual({
				step,
				order: expected,
			})
			expect({ step, id: await nativeCurrent() }).toEqual({ step, id: o[2] })
			expect({ step, unShuffled: state.unShuffledQueue.map((t) => t.id) }).toEqual({
				step,
				unShuffled: o.filter((id) => expected.includes(id)),
			})
		}

		await reorderQueue({ fromIndex: 0, toIndex: 4 })
		await check('move first to 4', [o[1], o[2], o[3], o[4], o[0], o[5]], 1)

		await removeItemFromQueue(0)
		await check('remove before current', [o[2], o[3], o[4], o[0], o[5]], 0)

		await removeItemFromQueue(3)
		await check('remove after current', [o[2], o[3], o[4], o[5]], 0)

		await reorderQueue({ fromIndex: 0, toIndex: 2 })
		await check('move current to 2', [o[3], o[4], o[2], o[5]], 2)

		expect(await TrackPlayer.getState()).toMatchObject({ currentState: 'paused' })
	}, 60000)

	it('tears the queue down when the last item is removed', async () => {
		await loadNewQueue({ track: tracks[0], tracklist: [tracks[0]], queue: 'Library' })
		const playlistId = PlayerQueue.getCurrentPlaylistId()!

		await removeItemFromQueue(0)

		const state = usePlayerQueueStore.getState()
		expect(state.queue).toEqual([])
		expect(state.unShuffledQueue).toEqual([])
		expect(state.currentIndex).toBeUndefined()
		expect(await until(() => PlayerQueue.getPlaylist(playlistId), null)).toBeNull()
	})
})
