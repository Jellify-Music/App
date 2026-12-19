import { beforeEach, describe, expect, mock, test } from 'bun:test'
import type { DeviceProfile } from '@jellyfin/sdk/lib/generated-client'
import type { TrackItem } from 'nitro-ui-player'
import {
	PlayerQueue,
	TrackPlayer,
	resetNitroPlayerMock,
} from '../../../../../tests/mocks/nitro-ui-player'

mock.module('app-androidpermissions', () => ({ AndroidPermissions: class {} }))

const updateTrackMediaInfo = mock(async (..._args: unknown[]) => {})
const resumeOnceResolved = mock()

mock.module('../../../player/utils/track-media-info', () => ({
	updateTrackMediaInfo,
	resumeOnceResolved,
	clearPendingResume: mock(),
}))

const { usePlayerQueueStore } = await import('../../../../stores/player/queue')
const { usePlayerPlaybackStore } = await import('../../../../stores/player/playback')
const { default: usePlayerStore } = await import('../../../../stores/player')
const { usePlayerSettingsStore } = await import('../../../../stores/settings/player')
const { useUsageSettingsStore } = await import('../../../../stores/settings/usage')
const { useStreamingDeviceProfileStore, useDownloadingDeviceProfileStore } =
	await import('../../../../stores/profile')
const { getDeviceProfile } = await import('../../../../utils/audio/device-profiles')
const { StreamingQuality } = await import('../../../../enums/audio-quality')
const handlers = await import('../../../player/utils/event-handlers')
const favoriteButton = await import('../../../player/utils/favorite-button')
const { syncDeviceProfiles, registerPlayerEventHandlers, restoreFromStorage } =
	await import('../../../player/utils/initialization')

const track = (id: string) => ({ id, url: '' }) as unknown as TrackItem

const withoutId = ({ Id: _id, ...profile }: DeviceProfile) => profile

const stored = [track('a'), track('b'), track('c')]

const defaultState = TrackPlayer.getState.getMockImplementation()!

const playerStates = (...tracks: Array<TrackItem | null>) => {
	let call = 0
	TrackPlayer.getState.mockImplementation(async () => ({
		...(await defaultState()),
		currentTrack: tracks[Math.min(call++, tracks.length - 1)],
	}))
}

beforeEach(() => {
	resetNitroPlayerMock()
	updateTrackMediaInfo.mockClear()
	resumeOnceResolved.mockClear()
	PlayerQueue.createPlaylist.mockImplementation(async () => 'restored')
	usePlayerQueueStore.setState({ queue: stored, currentIndex: 1, repeatMode: 'Playlist' })
	usePlayerPlaybackStore.setState({ position: 42 })
})

describe('syncDeviceProfiles', () => {
	test('rebuilds the streaming and downloading profiles from the quality settings', () => {
		usePlayerSettingsStore.setState({ streamingQuality: StreamingQuality.Low })
		useUsageSettingsStore.setState({ downloadQuality: StreamingQuality.High })

		syncDeviceProfiles()

		expect(withoutId(useStreamingDeviceProfileStore.getState().deviceProfile)).toEqual(
			withoutId(getDeviceProfile(StreamingQuality.Low, 'stream')),
		)
		expect(withoutId(useDownloadingDeviceProfileStore.getState().deviceProfile)).toEqual(
			withoutId(getDeviceProfile(StreamingQuality.High, 'download')),
		)
	})
})

describe('registerPlayerEventHandlers', () => {
	test('registers the player event handlers', () => {
		registerPlayerEventHandlers()

		expect(TrackPlayer.onTracksNeedUpdate).toHaveBeenCalledWith(handlers.onTracksNeedUpdate)
		expect(TrackPlayer.onChangeTrack).toHaveBeenCalledWith(handlers.onChangeTrack)
		expect(TrackPlayer.onPlaybackProgressChange).toHaveBeenCalledWith(
			handlers.onPlaybackProgress,
		)
		expect(TrackPlayer.onPlaybackStateChange).toHaveBeenCalledWith(
			handlers.onPlaybackStateChange,
		)
		expect(TrackPlayer.onSeek).toHaveBeenCalledWith(handlers.onSeek)
		expect(TrackPlayer.onNotificationButtonPress).toHaveBeenCalledWith(
			favoriteButton.onNotificationButtonPress,
		)
	})

	test('opens the player when the app was started from the notification', () => {
		usePlayerStore.setState({ isPlayerOpen: false })
		registerPlayerEventHandlers()

		const [callback] = TrackPlayer.appStartedWithNotification.mock.calls[0] as [
			(track: TrackItem) => void,
		]
		callback(track('a'))

		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
	})
})

describe('restoreFromStorage', () => {
	test('loads the persisted queue at the saved index without URLs or playing', async () => {
		const saved = [track('a'), { ...track('b'), url: 'https://stale/b' }, track('c')]
		usePlayerQueueStore.setState({ queue: saved })

		await restoreFromStorage()

		expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('Restored Playlist')
		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('restored', stored)
		expect(PlayerQueue.loadPlaylist).toHaveBeenCalledWith('restored', 1)
		expect(updateTrackMediaInfo).not.toHaveBeenCalled()
		expect(TrackPlayer.setRepeatMode).toHaveBeenCalledWith('Playlist')
		expect(PlayerQueue.deletePlaylist).not.toHaveBeenCalled()
		expect(TrackPlayer.play).not.toHaveBeenCalled()
	})

	test('waits for the current track URL before seeking to the saved position', async () => {
		playerStates(null, null, track('b'))
		TrackPlayer.getTracksNeedingUrls.mockImplementation(async () => [track('b'), track('c')])

		await restoreFromStorage()

		expect(TrackPlayer.seek).not.toHaveBeenCalled()
		expect(resumeOnceResolved).toHaveBeenCalledWith('b', 42)
	})

	test('seeks at once when the current track needs no URL', async () => {
		playerStates(null, null, track('b'))

		await restoreFromStorage()

		expect(TrackPlayer.seek.mock.calls).toEqual([[42]])
		expect(resumeOnceResolved).not.toHaveBeenCalled()
	})

	test('keeps the queue the car already started', async () => {
		playerStates(track('car'))

		await restoreFromStorage()

		expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
		expect(TrackPlayer.seek).not.toHaveBeenCalled()
		expect(TrackPlayer.setRepeatMode).toHaveBeenCalledWith('Playlist')
	})

	test('drops the restored playlist when the car starts a track mid-restore', async () => {
		playerStates(null, track('car'))

		await restoreFromStorage()

		expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('Restored Playlist')
		expect(PlayerQueue.deletePlaylist).toHaveBeenCalledWith('restored')
		expect(PlayerQueue.loadPlaylist).not.toHaveBeenCalled()
		expect(TrackPlayer.seek).not.toHaveBeenCalled()
		expect(TrackPlayer.setRepeatMode).toHaveBeenCalledWith('Playlist')
	})

	test('only restores the repeat mode and position without a persisted queue', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })

		await restoreFromStorage()

		expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
		expect(TrackPlayer.setRepeatMode).toHaveBeenCalledWith('Playlist')
		expect(TrackPlayer.seek.mock.calls).toEqual([[42]])
	})

	test('does not seek when the saved position is zero', async () => {
		usePlayerPlaybackStore.setState({ position: 0 })

		await restoreFromStorage()

		expect(TrackPlayer.seek).not.toHaveBeenCalled()
		expect(resumeOnceResolved).not.toHaveBeenCalled()
	})

	test('shares one restore between overlapping callers', async () => {
		const first = restoreFromStorage()
		const second = restoreFromStorage()

		expect(second).toBe(first)
		await first
		expect(PlayerQueue.createPlaylist).toHaveBeenCalledTimes(1)

		await restoreFromStorage()
		expect(PlayerQueue.createPlaylist).toHaveBeenCalledTimes(2)
	})
})
