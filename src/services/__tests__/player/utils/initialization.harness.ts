import { afterAll, beforeAll, describe, expect, it, waitFor } from 'nitro-ui-harness'
import { PlayerQueue, TrackPlayer, type TrackItem } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto, DeviceProfile } from '@jellyfin/sdk/lib/generated-client/models'
import { MediaInfoApi } from '@jellyfin/sdk/lib/generated-client'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../api/info'
import useJellifyStore from '../../../../stores/auth'
import { usePlayerQueueStore, setNewQueue } from '../../../../stores/player/queue'
import { usePlayerPlaybackStore } from '../../../../stores/player/playback'
import { usePlayerSettingsStore } from '../../../../stores/settings/player'
import { StreamingQuality } from '../../../../enums/audio-quality'
import { loadNewQueue } from '../../../../player/queuing'
import { mapDtoToTrack } from '../../../../utils/mapping/item-to-track'
import registerNitroPlayer from '../../../player'
import { restoreFromStorage } from '../../../player/utils/initialization'
import {
	findFixtureAlbumId,
	FIXTURE_FLAC_ALBUM_NAME,
	FIXTURE_MP3_ALBUM_NAME,
} from '../../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const SAVED_POSITION = 20

describe('player service start-up against the local fixture server', () => {
	const initialQueue = usePlayerQueueStore.getState()
	const initialPosition = usePlayerPlaybackStore.getState().position
	const initialSettings = usePlayerSettingsStore.getState()
	const original = MediaInfoApi.prototype.getPostedPlaybackInfo
	const playbackInfo: Array<{ itemId: string; profile: DeviceProfile | undefined }> = []
	let accessToken = ''
	let userId = ''
	let flacAlbum: BaseItemDto
	let flacTracks: BaseItemDto[]
	let mp3Album: BaseItemDto
	let mp3Tracks: BaseItemDto[]
	let restoredQueue: TrackItem[]
	let engineTrackBeforeStartUp: TrackItem | null | undefined

	const getJson = async <T>(path: string) =>
		(await fetch(`${SERVER}${path}`, {
			headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
		}).then((response) => response.json())) as unknown as T
	const albumTracks = async (albumId: string) =>
		(
			await getJson<{ Items: BaseItemDto[] }>(
				`/Items?userId=${userId}&ParentId=${albumId}&SortBy=ParentIndexNumber,IndexNumber,SortName&Fields=MediaSources`,
			)
		).Items
	const queuedUrl = (id: string) =>
		usePlayerQueueStore.getState().queue.find((track) => track.id === id)?.url ?? ''
	const reachesPlaying = async (id: string) => {
		await waitFor(
			async () => {
				const state = await TrackPlayer.getState()
				expect(state.currentTrack?.id).toBe(id)
				expect(state.currentState).toBe('playing')
				expect(state.currentPosition).toBeGreaterThan(1)
			},
			{ timeout: 30000 },
		)
	}
	const clearNativePlaylists = async () => {
		for (const playlist of PlayerQueue.getAllPlaylists())
			await PlayerQueue.deletePlaylist(playlist.id)
	}
	const unloadEngine = async () => {
		const empty = await PlayerQueue.createPlaylist('Empty')
		await PlayerQueue.loadPlaylist(empty)
		await clearNativePlaylists()
	}

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const session = { server: SERVER, userId, accessToken }
		const flacAlbumId = await findFixtureAlbumId(session, FIXTURE_FLAC_ALBUM_NAME)
		const mp3AlbumId = await findFixtureAlbumId(session, FIXTURE_MP3_ALBUM_NAME)
		flacAlbum = await getJson<BaseItemDto>(`/Users/${userId}/Items/${flacAlbumId}`)
		mp3Album = await getJson<BaseItemDto>(`/Users/${userId}/Items/${mp3AlbumId}`)
		flacTracks = await albumTracks(flacAlbumId)
		mp3Tracks = await albumTracks(mp3AlbumId)

		MediaInfoApi.prototype.getPostedPlaybackInfo = function (this: MediaInfoApi, ...args) {
			playbackInfo.push({
				itemId: args[0].itemId,
				profile: args[0].playbackInfoDto?.DeviceProfile ?? undefined,
			})
			return original.apply(this, args)
		}

		restoredQueue = flacTracks.map((track) => mapDtoToTrack(track, new Map()))
		usePlayerQueueStore.setState({ queue: restoredQueue, currentIndex: 2, repeatMode: 'track' })
		usePlayerPlaybackStore.setState({ position: SAVED_POSITION })
		usePlayerSettingsStore.setState({ streamingQuality: StreamingQuality.Original })
		await unloadEngine()
		engineTrackBeforeStartUp = (await TrackPlayer.getState()).currentTrack

		registerNitroPlayer()
		await waitFor(() => expect(PlayerQueue.getAllPlaylists().length).toBeGreaterThan(0), {
			timeout: 10000,
		})
		await restoreFromStorage()
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		MediaInfoApi.prototype.getPostedPlaybackInfo = original
		await clearNativePlaylists()
		usePlayerSettingsStore.getState().setStreamingQuality(initialSettings.streamingQuality)
		usePlayerQueueStore.setState(initialQueue, true)
		usePlayerPlaybackStore.setState({ position: initialPosition })
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('restores the persisted queue on start-up, paused at the saved index, position and repeat mode', async () => {
		expect(engineTrackBeforeStartUp).toBeFalsy()
		const playlists = PlayerQueue.getAllPlaylists()
		expect(playlists.map((playlist) => playlist.name)).toEqual(['Restored Playlist'])
		expect(playlists[0].tracks.map((track) => track.id)).toEqual(
			restoredQueue.map((track) => track.id),
		)
		await waitFor(
			async () => {
				const state = await TrackPlayer.getState()
				expect(state.currentTrack?.id).toBe(restoredQueue[2].id)
				expect(Math.abs(state.currentPosition - SAVED_POSITION)).toBeLessThan(1.5)
			},
			{ timeout: 15000 },
		)
		expect((await TrackPlayer.getState()).currentState).not.toBe('playing')
		expect(TrackPlayer.getRepeatMode()).toBe('track')
		expect(usePlayerQueueStore.getState().currentIndex).toBe(2)
		await waitFor(
			async () => {
				const [current] = await TrackPlayer.getTracksById([restoredQueue[2].id])
				expect(current?.url).toContain(`/Audio/${restoredQueue[2].id}/stream?`)
			},
			{ timeout: 15000 },
		)
		await TrackPlayer.setRepeatMode('off')
		usePlayerQueueStore.setState({ repeatMode: 'off' })
	}, 60_000)

	it('resolves album stream URLs through the registered handlers (Original)', async () => {
		expect(flacTracks.length).toBe(9)

		await loadNewQueue({
			track: flacTracks[0],
			index: 0,
			tracklist: flacTracks,
			queue: flacAlbum,
			shuffled: false,
			startPlayback: true,
		})
		await reachesPlaying(flacTracks[0].Id!)
		await TrackPlayer.pause()

		const lookahead = usePlayerSettingsStore.getState().lookahead
		await waitFor(
			() =>
				flacTracks.slice(0, lookahead).forEach((track) => {
					expect(queuedUrl(track.Id!)).toContain(
						`${SERVER}/Audio/${track.Id}/stream?playSessionId=`,
					)
					expect(queuedUrl(track.Id!)).toContain('&startTimeTicks=0&static=true')
				}),
			{ timeout: 15000 },
		)
		expect(playbackInfo.length).toBeGreaterThan(0)
		playbackInfo.forEach((call) =>
			expect(call.profile?.MusicStreamingTranscodingBitrate).toBeUndefined(),
		)
	}, 90_000)

	it('transcodes album tracks with the Low quality profile', async () => {
		usePlayerSettingsStore.getState().setStreamingQuality(StreamingQuality.Low)
		playbackInfo.length = 0

		await loadNewQueue({
			track: flacTracks[0],
			index: 0,
			tracklist: flacTracks,
			queue: flacAlbum,
			shuffled: false,
			startPlayback: true,
		})
		await waitFor(() => expect(queuedUrl(flacTracks[0].Id!)).toContain('AudioBitrate=192000'), {
			timeout: 15000,
		})
		await TrackPlayer.pause()

		expect(playbackInfo[0].itemId).toBe(flacTracks[0].Id!)
		expect(playbackInfo[0].profile?.MusicStreamingTranscodingBitrate).toBe(192000)
		const url = queuedUrl(flacTracks[0].Id!)
		expect(url).toContain(`${SERVER}/audio/`)
		expect(url).toContain(Platform.OS === 'android' ? '/master.m3u8?' : '/stream.aac?')
		expect(url).not.toContain('static=true')
	}, 90_000)

	it('adopts a queue started natively outside the app', async () => {
		await TrackPlayer.setRepeatMode('off')
		usePlayerQueueStore.setState({ repeatMode: 'off' })
		const appQueue = usePlayerQueueStore.getState().queue
		await loadNewQueue({
			track: mp3Tracks[0],
			index: 0,
			tracklist: mp3Tracks,
			queue: mp3Album,
			shuffled: false,
			startPlayback: false,
		})
		const carTracks: TrackItem[] = usePlayerQueueStore.getState().queue
		setNewQueue(appQueue, flacAlbum, 0, true)

		const carPlaylist = await PlayerQueue.createPlaylist('Car')
		await PlayerQueue.addTracksToPlaylist(carPlaylist, carTracks)
		await PlayerQueue.loadPlaylist(carPlaylist, 1)
		await TrackPlayer.play()

		await waitFor(
			() => {
				const state = usePlayerQueueStore.getState()
				expect(state.queueRef).toBe('Android Auto')
				expect(state.currentIndex).toBe(1)
				expect(state.shuffled).toBe(false)
				expect(state.queue.map((track) => track.id)).toEqual(carTracks.map((t) => t.id))
			},
			{ timeout: 20000 },
		)
		await TrackPlayer.pause()
	}, 60_000)
})
