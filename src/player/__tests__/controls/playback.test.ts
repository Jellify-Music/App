import { beforeEach, describe, expect, it, mock, type Mock } from 'bun:test'
import { TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'

const applyHapticFeedback = mock()
mock.module('../../../utils/haptics', () => ({ applyHapticFeedback }))

const { default: seekTo } = await import('../../controls/seek')
const { togglePlayback } = await import('../../controls/playback')
const { toggleRepeatMode } = await import('../../controls/repeat-mode')
const { usePlayerQueueStore } = await import('../../../stores/player/queue')

const state = (value: object) =>
	(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue(value)

describe('togglePlayback()', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		applyHapticFeedback.mockClear()
	})

	it('pauses when playing', async () => {
		state({ currentState: 'playing', totalDuration: 100, currentPosition: 10 })

		await togglePlayback()

		expect(applyHapticFeedback).toHaveBeenCalledWith('info')
		expect(TrackPlayer.pause).toHaveBeenCalled()
		expect(TrackPlayer.play).not.toHaveBeenCalled()
	})

	it('plays when paused without seeking', async () => {
		state({ currentState: 'paused', totalDuration: 100, currentPosition: 10 })

		await togglePlayback()

		expect(TrackPlayer.seek).not.toHaveBeenCalled()
		expect(TrackPlayer.play).toHaveBeenCalled()
	})

	it('seeks to the start before playing when the track has ended', async () => {
		state({ currentState: 'stopped', totalDuration: 100, currentPosition: 100 })

		await togglePlayback()

		expect(TrackPlayer.seek).toHaveBeenCalledWith(0)
		expect(TrackPlayer.play).toHaveBeenCalled()
	})
})

describe('seekTo()', () => {
	it('seeks the player with a haptic', async () => {
		resetNitroPlayerMock()
		applyHapticFeedback.mockClear()

		await seekTo(42)

		expect(applyHapticFeedback).toHaveBeenCalledWith('info')
		expect(TrackPlayer.seek).toHaveBeenCalledWith(42)
	})
})

describe('toggleRepeatMode()', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		usePlayerQueueStore.setState({ repeatMode: 'off' })
	})

	it('cycles off, Playlist, track, off and mirrors it to the player', () => {
		const seen: string[] = []
		for (let i = 0; i < 4; i++) {
			toggleRepeatMode()
			seen.push(usePlayerQueueStore.getState().repeatMode)
		}

		expect(seen).toEqual(['Playlist', 'track', 'off', 'Playlist'])
		expect(
			(TrackPlayer.setRepeatMode as unknown as Mock<(m: string) => void>).mock.calls,
		).toEqual([['Playlist'], ['track'], ['off'], ['Playlist']])
	})
})
