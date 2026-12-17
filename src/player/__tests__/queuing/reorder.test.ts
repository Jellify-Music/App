import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { PlayerQueue, type TrackItem, TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'

const getState = mock()
const setState = mock()

mock.module('../../../stores/player/queue', () => ({
	usePlayerQueueStore: { getState, setState },
	setNewQueue: mock(),
}))

const { default: reorderQueue } = await import('../../queuing/reorder')

const asMock = (fn: unknown) => fn as ReturnType<typeof mock>

const createTrack = (id: string): TrackItem =>
	({
		id,
		title: `Track ${id}`,
		artist: 'Artist',
		album: 'Album',
		duration: 180,
		url: '',
	}) as unknown as TrackItem

describe('Queue - reorderQueue', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		getState.mockReset()
		setState.mockReset()
	})

	it('updates currentIndex by current track id after reorder', async () => {
		const trackA = createTrack('a')
		const trackB = createTrack('b')
		const trackC = createTrack('c')
		const trackD = createTrack('d')

		const prevQueue = [trackA, trackB, trackC, trackD]
		const reorderedQueue = [trackB, trackC, trackD, trackA]

		getState.mockReturnValue({ queue: prevQueue, currentIndex: 2 })
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue('playlist-1')
		asMock(PlayerQueue.getPlaylist).mockReturnValue({ tracks: prevQueue })
		asMock(TrackPlayer.getActualQueue).mockResolvedValue(reorderedQueue)

		await reorderQueue({ fromIndex: 0, toIndex: 3 })

		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'a', 3)
		expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
		expect(setState).toHaveBeenCalledWith(expect.any(Function))

		const nextState = setState.mock.calls[0][0]({ queue: prevQueue, currentIndex: 2 })

		expect(nextState.queue).toEqual(reorderedQueue)
		expect(nextState.currentIndex).toBe(1)
	})

	it('falls back to previous index if current track is missing in updated queue', async () => {
		const trackA = createTrack('a')
		const trackB = createTrack('b')
		const trackC = createTrack('c')

		const prevQueue = [trackA, trackB, trackC]
		const updatedQueueWithoutCurrent = [trackA, trackB]

		getState.mockReturnValue({ queue: prevQueue, currentIndex: 2 })
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue('playlist-1')
		asMock(PlayerQueue.getPlaylist).mockReturnValue({ tracks: prevQueue })
		asMock(TrackPlayer.getActualQueue).mockResolvedValue(updatedQueueWithoutCurrent)

		await reorderQueue({ fromIndex: 0, toIndex: 1 })

		const nextState = setState.mock.calls[0][0]({ queue: prevQueue, currentIndex: 2 })

		expect(nextState.queue).toEqual(updatedQueueWithoutCurrent)
		expect(nextState.currentIndex).toBe(2)
		expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
	})

	it('returns early when there is no active playlist', async () => {
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue(undefined)

		await reorderQueue({ fromIndex: 0, toIndex: 1 })

		expect(PlayerQueue.getPlaylist).not.toHaveBeenCalled()
		expect(PlayerQueue.reorderTrackInPlaylist).not.toHaveBeenCalled()
		expect(TrackPlayer.getActualQueue).not.toHaveBeenCalled()
		expect(setState).not.toHaveBeenCalled()
	})
})
