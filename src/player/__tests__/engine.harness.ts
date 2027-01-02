import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import {
	DownloadManager,
	PlayerQueue,
	TrackPlayer,
	type DownloadConfig,
	type Reason,
	type TrackItem,
} from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../configs/networking/axios.config'
import { JellyfinInfo } from '../../api/info'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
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

describe('nitro-ui-player engine against the local fixture server', () => {
	let items: BaseItemDto[] = []
	let accessToken = ''
	const playlists: string[] = []
	const changes: { id: string; reason?: Reason }[] = []
	let previousDownloadConfig: DownloadConfig | undefined

	const artworkUrl = (item: BaseItemDto) => `${SERVER}/Items/${item.AlbumId}/Images/Primary`

	const toTrack = (item: BaseItemDto, url: string, duration: number): TrackItem => ({
		id: item.Id!,
		title: item.Name ?? '',
		artist: item.AlbumArtist ?? '',
		album: item.Album ?? '',
		duration,
		url,
		artwork: artworkUrl(item),
	})

	const staticTrack = (item: BaseItemDto) =>
		toTrack(
			item,
			`${SERVER}/Audio/${item.Id}/stream?static=true&ApiKey=${accessToken}`,
			(item.RunTimeTicks ?? 0) / TICKS_PER_SECOND,
		)

	const playQueue = async (tracks: TrackItem[], index: number) => {
		const id = await PlayerQueue.createPlaylist('issue-332 engine')
		playlists.push(id)
		await PlayerQueue.addTracksToPlaylist(id, tracks)
		await PlayerQueue.loadPlaylist(id, index)
		await TrackPlayer.play()
		const state = await until(
			() => TrackPlayer.getState(),
			(s) => s.currentState === 'playing' && s.currentIndex === index,
		)
		expect(state.currentIndex).toBe(index)
	}

	const playedPast = (seconds: number) =>
		until(
			() => TrackPlayer.getState(),
			(s) => s.currentState === 'playing' && s.currentPosition >= seconds,
		)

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
		).slice(0, 5)
		previousDownloadConfig = DownloadManager.getConfig()
		await TrackPlayer.setRepeatMode('off')
		TrackPlayer.onChangeTrack((track, reason) => changes.push({ id: track.id, reason }))
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		for (const id of playlists) await PlayerQueue.deletePlaylist(id).catch(() => undefined)
		for (const item of items)
			await DownloadManager.deleteDownloadedTrack(item.Id!).catch(() => undefined)
		if (previousDownloadConfig) DownloadManager.configure(previousDownloadConfig)
	})

	it('restarts the track past 2 s and goes to the previous track within 2 s', async () => {
		expect(items.length).toBe(5)
		await playQueue(items.slice(0, 4).map(staticTrack), 1)
		await TrackPlayer.seek(8)
		await playedPast(8)

		await TrackPlayer.skipToPrevious()
		const restarted = await until(
			() => TrackPlayer.getState(),
			(s) => s.currentPosition < 2,
		)
		expect(restarted.currentIndex).toBe(1)
		expect(restarted.currentPosition).toBeLessThan(2)

		await TrackPlayer.skipToPrevious()
		const back = await until(
			() => TrackPlayer.getState(),
			(s) => s.currentIndex === 0,
		)
		expect(back.currentIndex).toBe(0)
		await TrackPlayer.pause()
	}, 60000)

	it('reports a track that played to its end as end, and a skip as not end', async () => {
		const tracks = items.slice(0, 4).map(staticTrack)
		await playQueue(tracks, 0)
		changes.length = 0
		await TrackPlayer.seek(tracks[0].duration - 2)
		const ended = await until(
			() => changes.find((change) => change.id === tracks[1].id),
			(change) => change !== undefined,
		)
		expect(ended?.reason).toBe('end')

		changes.length = 0
		await TrackPlayer.skipToNext()
		const skipped = await until(
			() => changes.find((change) => change.id === tracks[2].id),
			(change) => change !== undefined,
		)
		expect(skipped).toBeDefined()
		expect(skipped?.reason).not.toBe('end')
		await TrackPlayer.pause()
	}, 60000)

	it('announces a play-next track once', async () => {
		const tracks = items.slice(0, 3).map(staticTrack)
		const extra = staticTrack(items[4])
		const other = await PlayerQueue.createPlaylist('issue-332 play next')
		playlists.push(other)
		await PlayerQueue.addTracksToPlaylist(other, [extra])
		await playQueue(tracks, 0)
		await TrackPlayer.playNext(extra.id)
		changes.length = 0
		await TrackPlayer.skipToNext()
		await until(
			() => TrackPlayer.getState(),
			(s) => s.currentTrack?.id === extra.id && s.currentState === 'playing',
		)
		await wait(2000)
		expect(changes.filter((change) => change.id === extra.id)).toHaveLength(1)
		await TrackPlayer.pause()
	}, 60000)

	it('waits for the URL of the chosen track under repeat all instead of restarting the queue', async () => {
		const tracks = items.slice(0, 4).map(staticTrack)
		await playQueue(tracks, 0)
		await TrackPlayer.setRepeatMode('Playlist')
		try {
			// Same tracks, but the chosen one has no URL yet, like a streamed track the user taps
			const lazy = tracks.map((track, index) => (index === 2 ? { ...track, url: '' } : track))
			changes.length = 0
			const id = await PlayerQueue.createPlaylist('lazy target')
			playlists.push(id)
			await PlayerQueue.addTracksToPlaylist(id, lazy)
			await PlayerQueue.loadPlaylist(id, 2)
			await TrackPlayer.play()
			await wait(1500)

			const waiting = await TrackPlayer.getState()
			expect(waiting.currentTrack?.id).toBe(tracks[2].id)
			expect(changes.filter((change) => change.id !== tracks[2].id)).toEqual([])

			await TrackPlayer.updateTracks([tracks[2]])
			const playing = await until(
				() => TrackPlayer.getState(),
				(s) => s.currentState === 'playing',
			)
			expect(playing.currentState).toBe('playing')
			expect(playing.currentTrack?.id).toBe(tracks[2].id)
		} finally {
			await TrackPlayer.setRepeatMode('off')
			await TrackPlayer.pause()
		}
	}, 60000)

	it('downloads queued tracks one at a time into place', async () => {
		const tracks = items.slice(0, 3).map(staticTrack)
		for (const track of tracks)
			await DownloadManager.deleteDownloadedTrack(track.id).catch(() => undefined)
		DownloadManager.configure({
			...previousDownloadConfig,
			maxConcurrentDownloads: 1,
			downloadArtwork: false,
			storageLocation: 'private',
		})

		let mostDownloading = 0
		const downloading = () => {
			const count = DownloadManager.getActiveDownloads().filter(
				(task) => task.state === 'downloading',
			).length
			mostDownloading = Math.max(mostDownloading, count)
		}
		for (const track of tracks) {
			await DownloadManager.downloadTrack(track)
			downloading()
		}
		const downloaded = await until(
			() => {
				downloading()
				return Promise.all(
					tracks.map((track) => DownloadManager.isTrackDownloaded(track.id)),
				)
			},
			(flags) => flags.every(Boolean),
			60000,
		)
		expect(downloaded).toEqual([true, true, true])
		expect(mostDownloading).toBeLessThanOrEqual(1)

		for (const track of tracks) {
			const path = await DownloadManager.getLocalPath(track.id)
			expect(path).toContain(track.id)
			expect(path).not.toContain('.partial')
		}
	}, 90000)
})
