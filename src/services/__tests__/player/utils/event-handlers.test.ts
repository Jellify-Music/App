import { afterEach, beforeEach, describe, expect, jest, mock, test } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'
import {
	PlayerQueue,
	TrackPlayer,
	resetNitroPlayerMock,
} from '../../../../../tests/mocks/nitro-ui-player'

const started = mock((..._args: unknown[]) => {})
const completed = mock((..._args: unknown[]) => {})
const progressInner = mock((..._args: unknown[]) => {})

mock.module('../../../../api/mutations/playback/functions/playback-started', () => ({
	default: started,
}))
mock.module('../../../../api/mutations/playback/functions/playback-completed', () => ({
	default: completed,
}))

const syncFavoriteButton = mock(async (..._args: unknown[]) => {})
mock.module('../../../player/utils/favorite-button', () => ({ syncFavoriteButton }))

const autoDownload = mock(async (..._args: unknown[]) => {})
mock.module('../../../player/utils/auto-download', () => ({ default: autoDownload }))

const captureError = mock((..._args: unknown[]) => {})
const logging = await import('../../../../utils/logging')
mock.module('../../../../utils/logging', () => ({ ...logging, captureError }))

const calls: string[] = []
const normalize = mock(async (..._args: unknown[]) => {})
mock.module('../../../../utils/audio/normalization', () => ({
	default: normalize,
}))

const { SessionApi } = await import('@jellyfin/sdk/lib/generated-client')
SessionApi.prototype.reportPlaybackProgress = progressInner as never

const authUtils = await import('../../../../stores/auth/utils')
mock.module('../../../../stores/auth/utils', () => ({
	...authUtils,
	getApi: () => ({ configuration: {}, basePath: '', axiosInstance: {} }),
}))

const { usePlayerQueueStore } = await import('../../../../stores/player/queue')
const { usePlayerPlaybackStore } = await import('../../../../stores/player/playback')
const { onChangeTrack, onPlaybackProgress, onPlaybackStateChange, onSeek } =
	await import('../../../player/utils/event-handlers')

const track = (id: string) =>
	({
		id,
		extraPayload: { sessionId: 'session', item: '{}', mediaSourceInfo: '{}' },
	}) as unknown as TrackItem

let clock = 0

const first = track('a')
const second = track('b')

const defaultState = TrackPlayer.getState.getMockImplementation()!

beforeEach(() => {
	resetNitroPlayerMock()
	jest.useFakeTimers()
	clock += 1_000_000
	jest.setSystemTime(clock)
	started.mockClear()
	autoDownload.mockClear()
	syncFavoriteButton.mockClear()
	captureError.mockClear()
	completed.mockClear()
	normalize.mockClear()
	calls.length = 0
	progressInner.mockClear()
	usePlayerQueueStore.setState({ queue: [first, second], currentIndex: 0 })
	usePlayerPlaybackStore.setState({ position: 0 })
	onPlaybackStateChange('stopped', 'skip')
})

afterEach(() => {
	jest.advanceTimersByTime(60_000)
	jest.useRealTimers()
})

describe('onChangeTrack', () => {
	test('moves the queue index to the track and reports playback started', async () => {
		await onChangeTrack(second, 'skip')

		expect(usePlayerQueueStore.getState().currentIndex).toBe(1)
		expect(started).toHaveBeenCalledWith(second)
	})

	test('syncs the media controls favorite button for the new track', async () => {
		await onChangeTrack(second, 'skip')

		expect(syncFavoriteButton).toHaveBeenCalledWith(second)
	})

	test('applies normalization for the new track after the index update and before reporting started', async () => {
		started.mockImplementationOnce(() => {
			calls.push('started')
		})
		normalize.mockImplementationOnce(async () => {
			const index = usePlayerQueueStore.getState().currentIndex
			await Promise.resolve()
			calls.push(`normalize at index ${index}`)
		})

		await onChangeTrack(second, 'skip')

		expect(normalize).toHaveBeenCalledWith(second)
		expect(calls).toEqual(['normalize at index 1', 'started'])
	})

	test('keeps the previous index when the track is not in the queue', async () => {
		await onChangeTrack(track('x'))

		expect(usePlayerQueueStore.getState().currentIndex).toBe(0)
	})

	test('adopts the native playlist when the car started a track the store has never seen', async () => {
		const carTracks = [track('x'), track('y'), track('z')]
		TrackPlayer.getState.mockImplementation(async () => ({
			...(await defaultState()),
			currentPlaylistId: 'car',
		}))
		PlayerQueue.getPlaylist.mockImplementation(((id: string) =>
			id === 'car' ? { id, name: 'Car', tracks: carTracks } : null) as never)
		usePlayerQueueStore.setState({ queueRef: 'Recently Played', shuffled: true })

		await onChangeTrack(carTracks[1])

		const state = usePlayerQueueStore.getState()
		expect(state.queue).toBe(carTracks)
		expect(state.queueRef).toBe('Android Auto')
		expect(state.currentIndex).toBe(1)
		expect(state.shuffled).toBe(false)
		expect(started).toHaveBeenCalledWith(carTracks[1])
	})

	test('keeps the previous index when the native playlist does not hold the track', async () => {
		TrackPlayer.getState.mockImplementation(async () => ({
			...(await defaultState()),
			currentPlaylistId: 'car',
		}))
		PlayerQueue.getPlaylist.mockImplementation((() => ({
			id: 'car',
			name: 'Car',
			tracks: [track('y')],
		})) as never)

		await onChangeTrack(track('x'))

		const state = usePlayerQueueStore.getState()
		expect(state.queue).toEqual([first, second])
		expect(state.currentIndex).toBe(0)
	})

	test('does not read the native playlist when the track is in the queue', async () => {
		await onChangeTrack(second)

		expect(TrackPlayer.getState).not.toHaveBeenCalled()
		expect(PlayerQueue.getPlaylist).not.toHaveBeenCalled()
	})
})

describe('onPlaybackProgress', () => {
	test('hands position, duration and the current track to auto download', async () => {
		await onPlaybackProgress(30, 90)
		expect(autoDownload).toHaveBeenCalledWith(30, 90, first)
	})

	test('captures auto download failures with the upstream message', async () => {
		const error = new Error('boom')
		autoDownload.mockImplementationOnce(async () => {
			throw error
		})
		await onPlaybackProgress(31, 90)
		await Promise.resolve()
		await Promise.resolve()
		expect(captureError).toHaveBeenCalledWith(
			error,
			'Auto Download',
			'Error in auto-download logic during playback progress. Position: 31, Total Duration: 90, Track ID: a',
		)
	})

	test('stores the position and ignores a repeated second', async () => {
		await onPlaybackProgress(5, 90)
		usePlayerPlaybackStore.setState({ position: 0 })
		await onPlaybackProgress(5, 90)

		expect(usePlayerPlaybackStore.getState().position).toBe(0)
	})

	test('reports completed once past two thirds of the duration', async () => {
		await onChangeTrack(first)
		await onPlaybackProgress(60, 90)
		expect(completed).not.toHaveBeenCalled()

		await onPlaybackProgress(61, 90)
		await onPlaybackProgress(62, 90)
		expect(completed).toHaveBeenCalledTimes(1)
		expect(completed).toHaveBeenCalledWith(first)

		await onChangeTrack(first)
		await onPlaybackProgress(70, 90)
		expect(completed).toHaveBeenCalledTimes(2)
	})

	test('does nothing without a current track', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		await onPlaybackProgress(80, 90)

		expect(completed).not.toHaveBeenCalled()
	})
})

describe('onPlaybackStateChange', () => {
	beforeEach(() => {
		usePlayerPlaybackStore.setState({ position: 12 })
	})

	test('reports a pause after playing', async () => {
		onPlaybackStateChange('playing', undefined)
		onPlaybackStateChange('paused', undefined)
		await Promise.resolve()

		expect(progressInner).toHaveBeenCalledTimes(1)
		const [{ playbackProgressInfo }] = progressInner.mock.calls[0] as [
			{ playbackProgressInfo: Record<string, unknown> },
		]
		expect(playbackProgressInfo).toMatchObject({
			PlaySessionId: 'session',
			ItemId: 'a',
			PositionTicks: 120_000_000,
			IsPaused: true,
			PlayMethod: 'DirectPlay',
		})
	})

	test('reports a resume after a pause once the throttle has passed', async () => {
		onPlaybackStateChange('playing', undefined)
		onPlaybackStateChange('paused', undefined)
		jest.advanceTimersByTime(15_000)
		onPlaybackStateChange('playing', undefined)
		await Promise.resolve()

		expect(progressInner).toHaveBeenCalledTimes(2)
		const [{ playbackProgressInfo }] = progressInner.mock.calls[1] as [
			{ playbackProgressInfo: Record<string, unknown> },
		]
		expect(playbackProgressInfo.IsPaused).toBe(false)
	})

	test('drops a report within 15 seconds of the previous one', async () => {
		onPlaybackStateChange('playing', undefined)
		onPlaybackStateChange('paused', undefined)
		jest.advanceTimersByTime(14_999)
		onPlaybackStateChange('playing', undefined)
		await Promise.resolve()

		expect(progressInner).toHaveBeenCalledTimes(1)
	})

	test('does not report a first play, or any change with the skip reason', async () => {
		onPlaybackStateChange('playing', undefined)
		onPlaybackStateChange('paused', 'skip')
		await Promise.resolve()

		expect(progressInner).not.toHaveBeenCalled()
	})

	test('does not report without a current track', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		onPlaybackStateChange('playing', undefined)
		onPlaybackStateChange('paused', undefined)
		await Promise.resolve()

		expect(progressInner).not.toHaveBeenCalled()
	})
})

describe('onSeek', () => {
	test('floors the position and reports it with the paused flag', async () => {
		onPlaybackStateChange('paused', undefined)
		onSeek(33.9)
		await Promise.resolve()

		expect(usePlayerPlaybackStore.getState().position).toBe(33)
		const [{ playbackProgressInfo }] = progressInner.mock.calls[0] as [
			{ playbackProgressInfo: Record<string, unknown> },
		]
		expect(playbackProgressInfo).toMatchObject({ PositionTicks: 330_000_000, IsPaused: true })
	})

	test('shares the throttle with state change reports', async () => {
		onPlaybackStateChange('playing', undefined)
		onSeek(10)
		onPlaybackStateChange('paused', undefined)
		await Promise.resolve()

		expect(progressInner).toHaveBeenCalledTimes(1)
	})
})
