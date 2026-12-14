import { beforeEach, describe, expect, it, mock, type Mock } from 'bun:test'
import { TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'
import { SKIP_TO_PREVIOUS_THRESHOLD } from '../../../configs/player/index.config'

mock.module('../../../utils/haptics', () => ({ applyHapticFeedback: mock() }))

const { previous, skip } = await import('../../controls')
const { usePlayerQueueStore } = await import('../../../stores/player/queue')

describe('Player Controls', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		usePlayerQueueStore.setState({ repeatMode: 'off' })
		;(TrackPlayer.getActualQueue as Mock<() => Promise<unknown>>).mockResolvedValue([])
	})

	describe('previous()', () => {
		it('should skip to previous track when position is below threshold and start playback', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 1,
				currentPosition: SKIP_TO_PREVIOUS_THRESHOLD - 1,
				currentState: 'playing',
			})

			await previous()

			expect(TrackPlayer.skipToPrevious).toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('should seek to beginning when position is at or above threshold and start playback', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 1,
				currentPosition: SKIP_TO_PREVIOUS_THRESHOLD + 1,
				currentState: 'playing',
			})

			await previous()

			expect(TrackPlayer.seek).toHaveBeenCalledWith(0)
			expect(TrackPlayer.skipToPrevious).not.toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('should not resume playback if player was paused', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 1,
				currentPosition: 1,
				currentState: 'paused',
			})

			await previous()

			expect(TrackPlayer.skipToPrevious).toHaveBeenCalled()
			expect(TrackPlayer.play).not.toHaveBeenCalled()
		})

		it('should skip to previous at exactly the threshold boundary and start playback', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 1,
				currentPosition: SKIP_TO_PREVIOUS_THRESHOLD,
				currentState: 'playing',
			})

			await previous()

			expect(TrackPlayer.skipToPrevious).toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})
		it('should wrap to the last track when skipping back from the first track with repeat all', async () => {
			usePlayerQueueStore.setState({ repeatMode: 'Playlist' })
			;(TrackPlayer.getActualQueue as Mock<() => Promise<unknown>>).mockResolvedValue([
				{ id: 'a' },
				{ id: 'b' },
				{ id: 'c' },
			])
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 0,
				currentPosition: SKIP_TO_PREVIOUS_THRESHOLD - 1,
				currentState: 'playing',
			})

			await previous()

			expect(TrackPlayer.skipToIndex).toHaveBeenCalledWith(2)
			expect(TrackPlayer.skipToPrevious).not.toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('should seek to beginning of the first track past the threshold with repeat all', async () => {
			usePlayerQueueStore.setState({ repeatMode: 'Playlist' })
			;(TrackPlayer.getActualQueue as Mock<() => Promise<unknown>>).mockResolvedValue([
				{ id: 'a' },
				{ id: 'b' },
			])
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 0,
				currentPosition: SKIP_TO_PREVIOUS_THRESHOLD + 1,
				currentState: 'playing',
			})

			await previous()

			expect(TrackPlayer.seek).toHaveBeenCalledWith(0)
			expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
		})

		it('should skip to previous normally on the first track when repeat is off', async () => {
			;(TrackPlayer.getActualQueue as Mock<() => Promise<unknown>>).mockResolvedValue([
				{ id: 'a' },
				{ id: 'b' },
			])
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 0,
				currentPosition: SKIP_TO_PREVIOUS_THRESHOLD - 1,
				currentState: 'playing',
			})

			await previous()

			expect(TrackPlayer.skipToPrevious).toHaveBeenCalled()
			expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
		})
	})

	describe('skip()', () => {
		it('should skip to specific index when provided and start playback', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 2,
				currentState: 'playing',
			})

			await skip(5)

			expect(TrackPlayer.skipToIndex).toHaveBeenCalledWith(5)
			expect(TrackPlayer.skipToNext).not.toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('should skip to next track when index is undefined and start playback', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 2,
				currentState: 'paused',
			})

			await skip(undefined)

			expect(TrackPlayer.skipToNext).toHaveBeenCalled()
			expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('does not read the player state or queue for a plain skip with repeat off', async () => {
			await skip(undefined)

			expect(TrackPlayer.getState).not.toHaveBeenCalled()
			expect(TrackPlayer.getActualQueue).not.toHaveBeenCalled()
			expect(TrackPlayer.skipToNext).toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('does nothing when skipping to the track that is playing', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 3,
				currentState: 'playing',
			})

			await skip(3)

			expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
			expect(TrackPlayer.play).not.toHaveBeenCalled()
		})

		it('should skip to index 0 and start playback', async () => {
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 2,
				currentState: 'paused',
			})

			await skip(0)

			expect(TrackPlayer.skipToIndex).toHaveBeenCalledWith(0)
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('should wrap to the first track when skipping past the last track with repeat all', async () => {
			usePlayerQueueStore.setState({ repeatMode: 'Playlist' })
			;(TrackPlayer.getActualQueue as Mock<() => Promise<unknown>>).mockResolvedValue([
				{ id: 'a' },
				{ id: 'b' },
				{ id: 'c' },
			])
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 2,
				currentState: 'playing',
			})

			await skip(undefined)

			expect(TrackPlayer.skipToIndex).toHaveBeenCalledWith(0)
			expect(TrackPlayer.skipToNext).not.toHaveBeenCalled()
			expect(TrackPlayer.play).toHaveBeenCalled()
		})

		it('should skip to next normally on the last track when repeat is off', async () => {
			;(TrackPlayer.getActualQueue as Mock<() => Promise<unknown>>).mockResolvedValue([
				{ id: 'a' },
				{ id: 'b' },
			])
			;(TrackPlayer.getState as Mock<() => Promise<unknown>>).mockResolvedValue({
				currentIndex: 1,
				currentState: 'playing',
			})

			await skip(undefined)

			expect(TrackPlayer.skipToNext).toHaveBeenCalled()
			expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
		})
	})
})
