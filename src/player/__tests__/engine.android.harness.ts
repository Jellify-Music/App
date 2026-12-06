import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { PlayerQueue, TrackPlayer, type Reason, type TrackItem } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../configs/networking/axios.config'
import { JellyfinInfo } from '../../api/info'

// The emulator reaches the host's fixture server at 10.0.2.2
const SERVER = 'http://10.0.2.2:8096'
const SAVED_ARTWORK_PLAYLIST = 'issue-332 saved artwork'
const MISSING_ITEM_ID = '00000000000000000000000000000000'
const TICKS_PER_SECOND = 10_000_000

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function until<T>(read: () => T | Promise<T>, done: (value: T) => boolean, timeout = 20000) {
	const end = Date.now() + timeout
	let value = await read()
	while (!done(value) && Date.now() < end) {
		await wait(250)
		value = await read()
	}
	return value
}

describe('nitro-ui-player engine on Android against the local fixture server', () => {
	let items: BaseItemDto[] = []
	let accessToken = ''
	const playlists: string[] = []
	const errors: Reason[] = []

	const track = (item: BaseItemDto, url: string, duration: number): TrackItem => ({
		id: item.Id!,
		title: item.Name ?? '',
		artist: item.AlbumArtist ?? '',
		album: item.Album ?? '',
		duration,
		url,
	})

	const artworkUrl = (item: BaseItemDto) => `${SERVER}/Items/${item.AlbumId}/Images/Primary`

	const staticTrack = (item: BaseItemDto) =>
		track(
			item,
			`${SERVER}/Audio/${item.Id}/stream?static=true&ApiKey=${accessToken}`,
			(item.RunTimeTicks ?? 0) / TICKS_PER_SECOND,
		)

	const transcodedTrack = (item: BaseItemDto, duration: number) =>
		track(
			item,
			`${SERVER}/Audio/${item.Id}/stream.aac?audioCodec=aac&static=false&ApiKey=${accessToken}`,
			duration,
		)

	const loadQueue = async (tracks: TrackItem[], index: number) => {
		const id = await PlayerQueue.createPlaylist('issue-332 engine android')
		playlists.push(id)
		await PlayerQueue.addTracksToPlaylist(id, tracks)
		await PlayerQueue.loadPlaylist(id, index)
	}

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		const response = await fetch(
			`${SERVER}/Items?userId=${data.User!.Id}&IncludeItemTypes=Audio&Recursive=true&SortBy=SortName&Limit=40`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		)
		const { Items } = (await response.json()) as { Items: BaseItemDto[] }
		items = Items.filter(
			(item) => item.Container === 'mp3' && (item.RunTimeTicks ?? 0) >= 20 * TICKS_PER_SECOND,
		).slice(0, 2)
		await TrackPlayer.setRepeatMode('off')
		TrackPlayer.onPlaybackStateChange((_, reason) => {
			if (reason === 'error') errors.push(reason)
		})
	})

	afterAll(async () => {
		await loadQueue([staticTrack(items[0])], 0)
		await TrackPlayer.play()
		await until(
			() => TrackPlayer.getState(),
			(s) => s.currentState === 'playing',
		)
		await TrackPlayer.pause()
		for (const id of playlists) await PlayerQueue.deletePlaylist(id).catch(() => undefined)
	})

	it('restarts a stream that cannot seek when the track has a duration', async () => {
		const duration = (items[1].RunTimeTicks ?? 0) / TICKS_PER_SECOND
		await loadQueue([staticTrack(items[0]), transcodedTrack(items[1], duration)], 1)
		await TrackPlayer.play()
		await until(
			() => TrackPlayer.getState(),
			(s) => s.currentState === 'playing' && s.currentPosition >= 4,
		)

		await TrackPlayer.skipToPrevious()
		const restarted = await until(
			() => TrackPlayer.getState(),
			(s) => s.currentPosition < 2,
		)
		expect(restarted.currentIndex).toBe(1)
		expect(restarted.currentPosition).toBeLessThan(2)
		await TrackPlayer.pause()
	}, 60000)

	it('goes to the previous track from a stream with no duration that cannot seek', async () => {
		expect(items.length).toBe(2)
		await loadQueue(
			[
				track(
					items[0],
					`${SERVER}/Audio/${items[0].Id}/stream?static=true&ApiKey=${accessToken}`,
					0,
				),
				transcodedTrack(items[1], 0),
			],
			1,
		)
		await TrackPlayer.play()
		await until(
			() => TrackPlayer.getState(),
			(s) => s.currentState === 'playing' && s.currentPosition >= 4,
		)

		await TrackPlayer.skipToPrevious()
		const back = await until(
			() => TrackPlayer.getState(),
			(s) => s.currentIndex === 0,
		)
		expect(back.currentIndex).toBe(0)
		await TrackPlayer.pause()
	}, 60000)

	it('play() loads an idle player again', async () => {
		await loadQueue(
			[
				track(
					{ ...items[0], Id: MISSING_ITEM_ID },
					`${SERVER}/Audio/${MISSING_ITEM_ID}/stream?static=true&ApiKey=${accessToken}`,
					30,
				),
			],
			0,
		)
		errors.length = 0
		await TrackPlayer.play()
		await until(
			() => errors.length,
			(count) => count > 0,
		)
		await wait(1000)
		const failed = errors.length
		expect(failed).toBeGreaterThan(0)
		expect((await TrackPlayer.getState()).currentState).toBe('stopped')

		await TrackPlayer.play()
		const count = await until(
			() => errors.length,
			(n) => n > failed,
			20000,
		)
		expect(count).toBe(failed + 1)
	}, 60000)

	it('restores saved track artwork as the URL after a cold start (checked on the next run)', async () => {
		const art = artworkUrl(items[0])
		const saved = PlayerQueue.getAllPlaylists().find(
			(playlist) => playlist.name === SAVED_ARTWORK_PLAYLIST,
		)
		if (saved) {
			expect(saved.tracks.map((entry) => entry.artwork)).toEqual([art, art])
			await PlayerQueue.deletePlaylist(saved.id)
		}

		const id = await PlayerQueue.createPlaylist(SAVED_ARTWORK_PLAYLIST)
		await PlayerQueue.addTracksToPlaylist(id, [
			{ ...staticTrack(items[0]), artwork: art },
			{ ...staticTrack(items[1]), artwork: `Second(value=${art})` },
		])
		expect(PlayerQueue.getPlaylist(id)?.tracks[0].artwork).toBe(art)
	})
})
