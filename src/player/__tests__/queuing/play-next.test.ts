import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { TrackItem } from 'nitro-ui-player'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'
import { QueuingType } from '../../../enums/queuing-type'

const getQueueState = mock()
const setQueueState = mock()
const mapDtosToTracks = mock()

mock.module('../../../stores/player/queue', () => ({
	usePlayerQueueStore: { getState: getQueueState, setState: setQueueState },
}))
mock.module('../../../utils/mapping/item-to-track', () => ({ mapDtosToTracks }))
mock.module('../../../hooks/downloads/utils', () => ({
	ensureDownloadedTracks: mock(async () => []),
}))

const createTrack = (id: string): TrackItem =>
	({
		id,
		title: id,
		artist: 'Artist',
		album: 'Album',
		duration: 180,
		url: `https://example.com/${id}.mp3`,
		extraPayload: { sourceType: 'stream', sessionId: 'TEST_SESSION_ID' },
	}) as unknown as TrackItem

const dto = (id: string) => ({ Id: id }) as BaseItemDto

const asMock = (fn: unknown) => fn as ReturnType<typeof mock>

const setup = () => {
	resetNitroPlayerMock()
	getQueueState.mockReset()
	setQueueState.mockReset()
	mapDtosToTracks.mockReset()
	asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue('playlist-1')
	mapDtosToTracks.mockImplementation((dtos: BaseItemDto[]) => dtos.map((d) => createTrack(d.Id!)))
}

const { default: playNextInQueue } = await import('../../queuing/play-next')

const queueState = (currentIndex: number | undefined, ids: string[]) => {
	const queue = ids.map(createTrack)
	getQueueState.mockReturnValue({ currentIndex, queue, unShuffledQueue: queue })
	return queue
}

describe('Queue - playNextInQueue', () => {
	beforeEach(setup)

	it('reorders existing tracks to play next position', async () => {
		queueState(0, ['a', 'b', 'c'])

		await playNextInQueue({ tracks: [dto('b')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'b', 1)
		expect(PlayerQueue.addTracksToPlaylist).not.toHaveBeenCalled()
	})

	it('adds new tracks to the queue at insert index', async () => {
		queueState(0, ['a'])

		await playNextInQueue({ tracks: [dto('b')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.reorderTrackInPlaylist).not.toHaveBeenCalled()
		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
			'playlist-1',
			expect.any(Array),
			1,
		)
	})

	it('handles mixed tracks: reorder existing and add new', async () => {
		queueState(0, ['a', 'b'])

		await playNextInQueue({
			tracks: [dto('b'), dto('c')],
			queuingType: QueuingType.PlayNext,
		})

		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'b', 1)
		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
			'playlist-1',
			expect.arrayContaining([expect.objectContaining({ id: 'c' })]),
			1,
		)
	})

	it('reorders multiple existing tracks with increasing offsets', async () => {
		queueState(0, ['a', 'b', 'c', 'd'])

		await playNextInQueue({
			tracks: [dto('c'), dto('d')],
			queuingType: QueuingType.PlayNext,
		})

		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'c', 1)
		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'd', 2)
		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledTimes(2)
	})

	it('starts every reorder before any of them resolves', async () => {
		queueState(0, ['a', 'b', 'c', 'd'])
		const resolvers: Array<() => void> = []
		asMock(PlayerQueue.reorderTrackInPlaylist).mockImplementation(
			() => new Promise<void>((resolve) => resolvers.push(resolve)),
		)

		const pending = playNextInQueue({
			tracks: [dto('c'), dto('d')],
			queuingType: QueuingType.PlayNext,
		})
		await Promise.resolve()
		await Promise.resolve()
		await Promise.resolve()

		expect(resolvers).toHaveLength(2)
		resolvers.forEach((resolve) => resolve())
		await pending
	})

	it('subtracts reordered tracks that sit before the current track', async () => {
		queueState(2, ['a', 'b', 'c', 'd'])

		await playNextInQueue({
			tracks: [dto('a'), dto('b')],
			queuingType: QueuingType.PlayNext,
		})

		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'a', 1)
		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'b', 2)
	})

	it('calculates correct insert index with currentIndex in middle of queue', async () => {
		queueState(1, ['a', 'b', 'c', 'd'])

		await playNextInQueue({ tracks: [dto('e')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
			'playlist-1',
			expect.any(Array),
			2,
		)
	})

	it('calculates correct insert index with currentIndex at end of queue', async () => {
		queueState(2, ['a', 'b', 'c'])

		await playNextInQueue({ tracks: [dto('d')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
			'playlist-1',
			expect.any(Array),
			3,
		)
	})

	it('calculates insert index at 0 when no currentIndex', async () => {
		queueState(undefined, [])

		await playNextInQueue({ tracks: [dto('a')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
			'playlist-1',
			expect.any(Array),
			0,
		)
	})

	it('warns and returns early when no active playlist', async () => {
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue(null)
		queueState(0, [])
		const consoleSpy = spyOn(console, 'warn').mockImplementation(() => {})

		await playNextInQueue({ tracks: [dto('a')], queuingType: QueuingType.PlayNext })

		expect(consoleSpy).toHaveBeenCalledWith('playNextInQueue: No active playlist to add to')
		expect(PlayerQueue.reorderTrackInPlaylist).not.toHaveBeenCalled()
		expect(PlayerQueue.addTracksToPlaylist).not.toHaveBeenCalled()
		expect(setQueueState).not.toHaveBeenCalled()
		consoleSpy.mockRestore()
	})

	it('updates the store with the actual queue and the engine current index after a reorder', async () => {
		const [trackA, trackB, trackC] = queueState(0, ['a', 'b', 'c'])
		const updatedQueue = [trackB, trackA, trackC]
		asMock(TrackPlayer.getActualQueue).mockResolvedValue(updatedQueue)
		asMock(TrackPlayer.getCurrentTrackIndex).mockResolvedValue(1)

		await playNextInQueue({ tracks: [dto('b')], queuingType: QueuingType.PlayNext })

		expect(setQueueState).toHaveBeenCalledWith(expect.any(Function))
		const nextState = setQueueState.mock.calls[0][0]({
			unShuffledQueue: [trackA, trackB, trackC],
		})
		expect(nextState.queue).toEqual(updatedQueue)
		expect(nextState.currentIndex).toBe(1)
		expect(nextState.unShuffledQueue).toEqual([trackA, trackB, trackC, trackB])
	})

	it('keeps the current index when nothing was reordered', async () => {
		queueState(0, ['a'])

		await playNextInQueue({ tracks: [dto('b')], queuingType: QueuingType.PlayNext })

		expect(TrackPlayer.getCurrentTrackIndex).not.toHaveBeenCalled()
		const nextState = setQueueState.mock.calls[0][0]({ unShuffledQueue: [] })
		expect(nextState.currentIndex).toBe(0)
	})
})
