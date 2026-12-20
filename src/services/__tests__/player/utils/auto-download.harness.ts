import { afterAll, beforeAll, describe, expect, it, waitFor } from 'nitro-ui-harness'
import { DownloadManager, PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../api/info'
import useJellifyStore from '../../../../stores/auth'
import { storage } from '../../../../constants/storage'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import { useUsageSettingsStore } from '../../../../stores/settings/usage'
import { loadNewQueue } from '../../../../player/queuing'
import { configureDownloadManager } from '../../../storage'
import {
	onChangeTrack,
	onPlaybackProgress,
	onTracksNeedUpdate,
} from '../../../player/utils/event-handlers'
import { restoreUserDataLater } from '../../../../__tests__/support/fixture-writes'
import { findFixtureTrackId } from '../../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
/** Looked up by name in `beforeAll`: fixture ids depend on where the fixture lives. */
let FIXTURE_TRACK_ID = ''
const SERVER = `http://${ADDRESS}`

describe('auto download against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const initialQueue = usePlayerQueueStore.getState()
	const initialAutoDownload = useUsageSettingsStore.getState().autoDownload
	let track: BaseItemDto

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const accessToken = data.AccessToken!
		const userId = data.User!.Id!
		FIXTURE_TRACK_ID = await findFixtureTrackId({ server: SERVER, userId, accessToken })
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		await restoreUserDataLater({ server: SERVER, userId, accessToken }, [FIXTURE_TRACK_ID])
		const items = (await fetch(
			`${SERVER}/Items?userId=${userId}&Ids=${FIXTURE_TRACK_ID}&Fields=MediaSources`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		).then((response) => response.json())) as unknown as { Items: BaseItemDto[] }
		track = items.Items[0]

		configureDownloadManager()
		if (await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID))
			await DownloadManager.deleteDownloadedTrack(FIXTURE_TRACK_ID)

		TrackPlayer.onTracksNeedUpdate(onTracksNeedUpdate)
		TrackPlayer.onChangeTrack(onChangeTrack)
		TrackPlayer.onPlaybackProgressChange(onPlaybackProgress)
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		await DownloadManager.deleteDownloadedTrack(FIXTURE_TRACK_ID).catch(() => undefined)
		useUsageSettingsStore.setState({ autoDownload: initialAutoDownload })
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		usePlayerQueueStore.setState(initialQueue, true)
	})

	it('downloads the playing track once it passes 30% with auto download on', async () => {
		expect(track.Name).toBe('Distant Oceans')
		const duration = track.RunTimeTicks! / 10_000_000
		useUsageSettingsStore.setState({ autoDownload: true })

		await loadNewQueue({ track, tracklist: [track], queue: 'Library', startPlayback: true })
		await waitFor(
			async () => {
				expect((await TrackPlayer.getState()).currentPosition).toBeGreaterThan(1)
			},
			{ timeout: 30000 },
		)
		expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(false)

		await TrackPlayer.seek(Math.floor(duration * 0.35))
		await waitFor(
			async () => {
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(true)
			},
			{ timeout: 60000 },
		)
		const downloaded = await DownloadManager.getDownloadedTrack(FIXTURE_TRACK_ID)
		expect(downloaded?.originalTrack.id).toBe(FIXTURE_TRACK_ID)
	}, 120_000)
})
