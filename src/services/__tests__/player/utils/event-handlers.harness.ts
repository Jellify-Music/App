import { afterAll, beforeAll, describe, expect, it, waitFor } from 'nitro-ui-harness'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { SessionApi } from '@jellyfin/sdk/lib/generated-client'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../api/info'
import useJellifyStore from '../../../../stores/auth'
import { storage } from '../../../../constants/storage'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import { loadNewQueue } from '../../../../player/queuing'
import { mapDtoToTrack } from '../../../../utils/mapping/item-to-track'
import buildAudioApiUrl from '../../../../utils/mapping/item-to-audio-api-url'
import {
	onChangeTrack,
	onPlaybackProgress,
	onPlaybackStateChange,
	onSeek,
	onTracksNeedUpdate,
} from '../../../player/utils/event-handlers'
import { restoreUserDataLater } from '../../../../__tests__/support/fixture-writes'
import { findFixtureTrackId } from '../../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
/** Looked up by name in `beforeAll`: fixture ids depend on where the fixture lives. */
let FIXTURE_TRACK_ID = ''
const SERVER = `http://${ADDRESS}`
// iOS, as upstream's react-native-nitro-player 1.11.1: no Playing, so no play count, for a lazily loaded first track (#509)
const PLAYING_REPORTS = Platform.OS === 'ios' ? 0 : 2
// iOS: the new item's time jump reports progress through onSeek, which throttles the pause report
const PAUSE_REPORTED = Platform.OS !== 'ios'

interface Session {
	DeviceId: string
	NowPlayingItem?: { Id: string }
	PlayState?: { IsPaused?: boolean; PositionTicks?: number; PlayMethod?: string }
}

describe('playback reporting against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	const calls: Array<{ kind: string; body: Record<string, unknown> }> = []
	const originals = {
		start: SessionApi.prototype.reportPlaybackStart,
		progress: SessionApi.prototype.reportPlaybackProgress,
		stopped: SessionApi.prototype.reportPlaybackStopped,
	}
	let userId = ''
	let accessToken = ''
	let track: BaseItemDto
	let tracklist: BaseItemDto[]

	const authorization = () => `MediaBrowser Token="${accessToken}"`
	const getJson = async <T>(path: string) =>
		(await fetch(`${SERVER}${path}`, { headers: { Authorization: authorization() } }).then(
			(response) => response.json(),
		)) as unknown as T
	const ownSession = async () =>
		(await getJson<Session[]>('/Sessions')).find(
			(session) =>
				session.DeviceId === JellyfinInfo.deviceInfo.id &&
				session.NowPlayingItem?.Id === track.Id,
		)
	const playCount = async () =>
		(await getJson<{ UserData?: { PlayCount?: number } }>(`/Users/${userId}/Items/${track.Id}`))
			.UserData?.PlayCount ?? 0
	const bodies = (kind: string) => calls.filter((call) => call.kind === kind).map((c) => c.body)

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		userId = data.User!.Id!
		FIXTURE_TRACK_ID = await findFixtureTrackId({ server: SERVER, userId, accessToken })
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const items = await getJson<{ Items: BaseItemDto[] }>(
			`/Items?userId=${userId}&Ids=${FIXTURE_TRACK_ID}&Fields=MediaSources`,
		)
		track = items.Items[0]
		tracklist = (
			await getJson<{ Items: BaseItemDto[] }>(
				`/Items?userId=${userId}&ParentId=${track.AlbumId}&SortBy=ParentIndexNumber,IndexNumber,SortName&Fields=MediaSources`,
			)
		).Items
		await restoreUserDataLater(
			{ server: SERVER, userId, accessToken },
			tracklist.map(({ Id }) => Id!),
		)

		// iOS: the app's restored queue loads an item before the first play; without one AVPlayer can drop that play's rate (#531)
		if (Platform.OS === 'ios') {
			const warmUp = await PlayerQueue.createPlaylist('warm-up', undefined, undefined)
			await PlayerQueue.addTracksToPlaylist(warmUp, [
				{ ...mapDtoToTrack(track, new Map()), url: buildAudioApiUrl(track, undefined) },
			])
			await PlayerQueue.loadPlaylist(warmUp, 0)
			await waitFor(
				async () => expect((await TrackPlayer.getState()).totalDuration).toBeGreaterThan(0),
				{ timeout: 15000 },
			)
			await PlayerQueue.deletePlaylist(warmUp)
		}

		SessionApi.prototype.reportPlaybackStart = function (this: SessionApi, ...args) {
			calls.push({ kind: 'Playing', body: args[0]!.playbackStartInfo as never })
			return originals.start.apply(this, args)
		}
		SessionApi.prototype.reportPlaybackProgress = function (this: SessionApi, ...args) {
			calls.push({ kind: 'Progress', body: args[0]!.playbackProgressInfo as never })
			return originals.progress.apply(this, args)
		}
		SessionApi.prototype.reportPlaybackStopped = function (this: SessionApi, ...args) {
			calls.push({ kind: 'Stopped', body: args[0]!.playbackStopInfo as never })
			return originals.stopped.apply(this, args)
		}

		TrackPlayer.onTracksNeedUpdate(onTracksNeedUpdate)
		TrackPlayer.onChangeTrack(onChangeTrack)
		TrackPlayer.onPlaybackProgressChange(onPlaybackProgress)
		TrackPlayer.onPlaybackStateChange(onPlaybackStateChange)
		TrackPlayer.onSeek(onSeek)
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		SessionApi.prototype.reportPlaybackStart = originals.start
		SessionApi.prototype.reportPlaybackProgress = originals.progress
		SessionApi.prototype.reportPlaybackStopped = originals.stopped
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		usePlayerQueueStore.setState(initialQueue, true)
	})

	it('reports Playing, Progress on pause and resume, and Stopped past two thirds', async () => {
		expect(track.Name).toBe('Distant Oceans')
		const duration = track.RunTimeTicks! / 10_000_000
		const countBefore = await playCount()

		expect(tracklist[0].Id).toBe(track.Id)
		await loadNewQueue({ track, tracklist, queue: 'Library', startPlayback: true })

		await waitFor(
			async () => {
				expect((await TrackPlayer.getState()).currentPosition).toBeGreaterThan(1)
			},
			{ timeout: 30000 },
		)
		await waitFor(
			async () => {
				expect(bodies('Playing')).toHaveLength(PLAYING_REPORTS)
				expect(bodies('Progress')).toHaveLength(PAUSE_REPORTED ? 0 : 1)
				expect((await ownSession())?.PlayState?.PositionTicks).toBeDefined()
			},
			{ timeout: 15000 },
		)
		bodies('Playing').forEach((body) =>
			expect(body).toMatchObject({
				PlaySessionId: '',
				ItemId: track.Id,
				PositionTicks: 0,
				PlayMethod: 'DirectPlay',
			}),
		)

		await TrackPlayer.pause()
		await waitFor(
			async () => expect((await ownSession())?.PlayState?.IsPaused).toBe(PAUSE_REPORTED),
			{ timeout: 15000 },
		)
		expect(bodies('Progress')).toHaveLength(1)
		expect(bodies('Progress')[0]).toMatchObject({ ItemId: track.Id, IsPaused: PAUSE_REPORTED })

		await new Promise((resolve) => setTimeout(resolve, 15500))
		await TrackPlayer.play()
		await waitFor(async () => expect((await ownSession())?.PlayState?.IsPaused).toBe(false), {
			timeout: 15000,
		})
		expect(bodies('Progress')).toHaveLength(2)
		expect(bodies('Progress')[1]).toMatchObject({ ItemId: track.Id, IsPaused: false })

		await TrackPlayer.seek(Math.floor(duration * 0.7))
		await waitFor(async () => expect(bodies('Stopped')).toHaveLength(1), { timeout: 30000 })
		expect(bodies('Progress')).toHaveLength(2)
		expect(bodies('Stopped')[0]).toMatchObject({
			ItemId: track.Id,
			PositionTicks: track.RunTimeTicks,
		})
		if (PLAYING_REPORTS > 0)
			await waitFor(async () => expect(await playCount()).toBeGreaterThan(countBefore), {
				timeout: 15000,
			})
		expect(bodies('Playing')).toHaveLength(PLAYING_REPORTS)
	}, 120_000)
})
