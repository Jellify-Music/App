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

const { default: playLaterInQueue } = await import('../../queuing/play-later')

describe('Queue - playLaterInQueue', () => {
	beforeEach(() => {
		setup()
		getQueueState.mockReturnValue({ currentIndex: 0, queue: [], unShuffledQueue: [] })
	})

	it('adds tracks to the end of the queue', async () => {
		await playLaterInQueue({ tracks: [dto('a')], queuingType: QueuingType.PlayLater })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('playlist-1', [
			expect.objectContaining({ id: 'a' }),
		])
	})

	it('adds a track to the end of the queue with an undefined queuing type', async () => {
		await playLaterInQueue({ tracks: [dto('t1')], queuingType: undefined })

		const callArg = asMock(PlayerQueue.addTracksToPlaylist).mock.calls[0][1]
		expect(Array.isArray(callArg)).toBe(true)
		expect(callArg[0].id).toBe('t1')
	})

	it('still adds an empty list when there is nothing to add', async () => {
		await playLaterInQueue({ tracks: [], queuingType: QueuingType.PlayLater })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('playlist-1', [])
	})

	it('warns and returns early when no active playlist', async () => {
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue(null)
		const consoleSpy = spyOn(console, 'warn').mockImplementation(() => {})

		await playLaterInQueue({ tracks: [dto('a')], queuingType: QueuingType.PlayLater })

		expect(consoleSpy).toHaveBeenCalledWith('playLaterInQueue: No active playlist to add to')
		expect(PlayerQueue.addTracksToPlaylist).not.toHaveBeenCalled()
		consoleSpy.mockRestore()
	})

	it('updates the store with the actual queue after the operation', async () => {
		const trackA = createTrack('a')
		const trackB = createTrack('b')
		asMock(TrackPlayer.getActualQueue).mockResolvedValue([trackA, trackB])

		await playLaterInQueue({ tracks: [dto('b')], queuingType: QueuingType.PlayLater })

		expect(setQueueState).toHaveBeenCalledWith(expect.any(Function))
		const nextState = setQueueState.mock.calls[0][0]({ unShuffledQueue: [trackA] })
		expect(nextState.queue).toEqual([trackA, trackB])
		expect(nextState.unShuffledQueue).toEqual([trackA, trackB])
	})
})
