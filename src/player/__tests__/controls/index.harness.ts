import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { PlayerQueue, TrackPlayer, type TrackItem } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import useJellifyStore from '../../../stores/auth'
import { storage } from '../../../constants/storage'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { loadNewQueue } from '../../queuing'
import { previous, skip } from '../../controls'
import { togglePlayback } from '../../controls/playback'
import seekTo from '../../controls/seek'
import { toggleRepeatMode } from '../../controls/repeat-mode'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const MIN_TRACK_TICKS = 400_000_000
const SEEK_SECONDS = 25

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function until<T>(read: () => Promise<T>, done: (value: T) => boolean, timeout = 20000) {
	const end = Date.now() + timeout
	let value = await read()
	while (!done(value) && Date.now() < end) {
		await wait(250)
		value = await read()
	}
	return value
}

describe('player controls against the local fixture server', () => {
	const previousContext = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	let tracks: BaseItemDto[] = []
	let accessToken = ''

	const loadPlayable = async (index: number) => {
		await loadNewQueue({
			track: tracks[index],
			index,
			tracklist: tracks,
			queue: 'Library',
			startPlayback: false,
		})
		const queue = await TrackPlayer.getActualQueue()
		const playable: TrackItem[] = queue.map((track) => ({
			...track,
			url: `${SERVER}/Audio/${track.id}/stream?static=true`,
		}))
		await TrackPlayer.updateTracks(playable)
	}

	const playingState = () => TrackPlayer.getState()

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
		const { Items } = (await response.json()) as { Items: BaseItemDto[] }
		tracks = Items.filter(
			(item) => item.Container === 'mp3' && (item.RunTimeTicks ?? 0) >= MIN_TRACK_TICKS,
		).slice(0, 6)
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		if (previousContext === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previousContext)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		usePlayerQueueStore.setState(initialQueue, true)
	})

	it('toggles between playing and paused', async () => {
		expect(tracks.length).toBeGreaterThan(3)
		await loadPlayable(1)

		await togglePlayback()
		const playing = await until(playingState, (s) => s.currentState === 'playing')
		expect(playing.currentState).toBe('playing')

		await togglePlayback()
		const paused = await until(playingState, (s) => s.currentState === 'paused')
		expect(paused.currentState).toBe('paused')
	}, 60000)

	it('seeks to the requested position', async () => {
		await loadPlayable(0)
		await skip(1)
		const before = await until(
			playingState,
			(s) => s.currentState === 'playing' && s.currentPosition >= 2,
		)
		expect(before.currentIndex).toBe(1)
		await seekTo(SEEK_SECONDS)
		const seen: number[] = [before.currentPosition]
		const state = await until(
			async () => {
				const next = await playingState()
				seen.push(Math.round(next.currentPosition))
				return next
			},
			(s) => s.currentPosition >= SEEK_SECONDS - 1,
			15000,
		)
		expect(state.currentPosition >= SEEK_SECONDS - 1 ? 'ok' : seen.join(',')).toBe('ok')
		expect(state.currentPosition).toBeLessThan(SEEK_SECONDS + 10)
		await TrackPlayer.pause()
	}, 60000)

	it('skips forward, to an index and back, resuming playback', async () => {
		await loadPlayable(1)
		expect((await TrackPlayer.getState()).currentIndex).toBe(1)

		await skip(undefined)
		expect((await TrackPlayer.getState()).currentIndex).toBe(2)
		const playing = await until(playingState, (s) => s.currentState === 'playing')
		expect(playing.currentState).toBe('playing')

		await skip(2)
		expect((await TrackPlayer.getState()).currentIndex).toBe(2)

		await skip(0)
		expect((await TrackPlayer.getState()).currentIndex).toBe(0)
	}, 60000)

	it('restarts the track after 3 seconds and goes to the previous track within 3', async () => {
		await loadPlayable(2)
		await skip(2 + 1)
		await until(playingState, (s) => s.currentState === 'playing')
		await seekTo(10)
		await until(playingState, (s) => s.currentPosition >= 10)

		await previous()
		const restarted = await until(playingState, (s) => s.currentPosition < 5)
		expect(restarted.currentIndex).toBe(3)
		expect(restarted.currentPosition).toBeLessThan(5)

		await seekTo(1)
		await previous()
		const back = await TrackPlayer.getState()
		expect(back.currentIndex).toBe(2)
		await TrackPlayer.pause()
	}, 60000)

	it('cycles the repeat mode off, Playlist, track, off', async () => {
		usePlayerQueueStore.setState({ repeatMode: 'off' })

		toggleRepeatMode()
		expect(usePlayerQueueStore.getState().repeatMode).toBe('Playlist')
		toggleRepeatMode()
		expect(usePlayerQueueStore.getState().repeatMode).toBe('track')
		await wait(500)
		expect(TrackPlayer.getRepeatMode()).toBe('track')
		toggleRepeatMode()
		expect(usePlayerQueueStore.getState().repeatMode).toBe('off')
		await wait(500)
		expect(TrackPlayer.getRepeatMode()).toBe('off')
	}, 60000)
})
