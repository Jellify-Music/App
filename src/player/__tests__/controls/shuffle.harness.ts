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
import useLibraryStore from '../../../stores/library'
import { loadNewQueue } from '../../queuing'
import { handleLibraryShuffle, toggleShuffle } from '../../controls/shuffle'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const storeOrder = () => usePlayerQueueStore.getState().queue.map((t) => t.id)
const playlistOrder = () =>
	PlayerQueue.getPlaylist(PlayerQueue.getCurrentPlaylistId()!)!.tracks.map((t) => t.id)
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const nativeOrder = async (expected: string[]) => {
	const end = Date.now() + 2000
	let order = (await TrackPlayer.getActualQueue()).map((t) => t.id)
	while (JSON.stringify(order) !== JSON.stringify(expected) && Date.now() < end) {
		await wait(100)
		order = (await TrackPlayer.getActualQueue()).map((t) => t.id)
	}
	return order
}
const nativeCurrent = async (step: string) => ({
	step,
	id: (await TrackPlayer.getState()).currentTrack?.id,
})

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

describe('shuffle against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	const initialFilters = useLibraryStore.getState().filters.tracks
	let tracks: BaseItemDto[] = []

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const accessToken = data.AccessToken!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: data.User!.Id!, name: 'demo', accessToken },
			library: undefined,
		})
		useLibraryStore.getState().setTracksFilters({
			isFavorites: false,
			isDownloaded: false,
			isUnplayed: false,
			genreIds: undefined,
			yearMin: undefined,
			yearMax: undefined,
		})
		const response = await fetch(
			`${SERVER}/Items?userId=${data.User!.Id}&IncludeItemTypes=Audio&Recursive=true&Limit=60`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		)
		tracks = ((await response.json()) as { Items: BaseItemDto[] }).Items.filter(
			(item) => item.Container === 'mp3',
		).slice(0, 8)
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		for (const playlist of PlayerQueue.getAllPlaylists())
			if (playlist.name === 'Library Shuffle')
				await PlayerQueue.deletePlaylist(playlist.id).catch(() => undefined)
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		useLibraryStore.getState().setTracksFilters(initialFilters)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		usePlayerQueueStore.setState(initialQueue, true)
	})

	it('shuffles the native queue with the current track first and unshuffles around it', async () => {
		expect(tracks.length).toBe(8)
		const original = tracks.map((t) => t.Id!)
		await loadNewQueue({
			track: tracks[3],
			index: 3,
			tracklist: tracks,
			queue: 'Library',
			startPlayback: false,
		})
		expect(storeOrder()).toEqual(original)
		expect(usePlayerQueueStore.getState().shuffled).toBe(false)
		expect(await startThenPause()).toBe('playing')
		expect(await nativeCurrent('loaded')).toEqual({ step: 'loaded', id: original[3] })

		await toggleShuffle()

		const shuffledState = usePlayerQueueStore.getState()
		expect(shuffledState.shuffled).toBe(true)
		expect(shuffledState.currentIndex).toBe(0)
		expect(storeOrder()[0]).toBe(original[3])
		expect([...storeOrder()].sort()).toEqual([...original].sort())
		expect(shuffledState.unShuffledQueue.map((t) => t.id)).toEqual(original)
		expect(playlistOrder()).toEqual(storeOrder())
		expect(await nativeOrder(storeOrder())).toEqual(storeOrder())
		expect(await nativeCurrent('shuffled')).toEqual({ step: 'shuffled', id: original[3] })

		await toggleShuffle()

		const restored = usePlayerQueueStore.getState()
		expect(restored.shuffled).toBe(false)
		expect(restored.currentIndex).toBe(3)
		expect(restored.unShuffledQueue).toEqual([])
		expect(storeOrder()).toEqual(original)
		expect(playlistOrder()).toEqual(original)
		expect(await nativeOrder(original)).toEqual(original)
		expect(await nativeCurrent('unshuffled')).toEqual({ step: 'unshuffled', id: original[3] })
	}, 60000)

	it('flips the icon but leaves a single track queue alone', async () => {
		await loadNewQueue({
			track: tracks[0],
			tracklist: [tracks[0]],
			queue: 'Library',
			startPlayback: false,
		})

		await toggleShuffle()

		expect(usePlayerQueueStore.getState().shuffled).toBe(true)
		expect(storeOrder()).toEqual([tracks[0].Id!])
		expect(await nativeOrder([tracks[0].Id!])).toEqual([tracks[0].Id!])
	})

	it('loads 50 random library tracks into a Library Shuffle playlist', async () => {
		await handleLibraryShuffle()

		const state = usePlayerQueueStore.getState()
		const playlistId = PlayerQueue.getCurrentPlaylistId()!
		expect(PlayerQueue.getPlaylist(playlistId)!.name).toBe('Library Shuffle')
		expect(state.queue).toHaveLength(50)
		expect(state.queueRef).toBe('Library Shuffle')
		expect(state.currentIndex).toBe(0)
		expect(state.shuffled).toBe(true)
		expect(state.unShuffledQueue.map((t) => t.id)).toEqual(storeOrder())
		expect(playlistOrder()).toEqual(storeOrder())
		expect(await nativeOrder(storeOrder())).toEqual(storeOrder())

		const order = storeOrder()
		await toggleShuffle()

		expect(usePlayerQueueStore.getState().shuffled).toBe(false)
		expect(storeOrder()).toEqual(order)
		expect(await nativeOrder(order)).toEqual(order)
	})
})
