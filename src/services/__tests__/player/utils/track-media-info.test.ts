import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'
import { TrackPlayer, resetNitroPlayerMock } from '../../../../../tests/mocks/nitro-ui-player'

const resolveTrackUrls = mock()
const updateQueueTracks = mock()

mock.module('../../../../utils/fetching/track-media-info', () => ({
	__esModule: true,
	default: resolveTrackUrls,
}))

mock.module('../../../../stores/player/queue', () => ({
	usePlayerQueueStore: { getState: mock() },
	updateQueueTracks,
	setNewQueue: mock(),
}))

mock.module('../../../../utils/audio/normalization', () => ({ default: mock() }))

const { updateTrackMediaInfo, resumeOnceResolved, clearPendingResume } =
	await import('../../../player/utils/track-media-info')
const { onTracksNeedUpdate } = await import('../../../player/utils/event-handlers')

const createTrack = (id: string, url = `https://example.com/${id}.mp3`): TrackItem =>
	({
		id,
		title: id,
		artist: 'Artist',
		album: 'Album',
		duration: 180,
		url,
		extraPayload: { sessionId: 'SESSION', mediaSourceInfo: '{}', item: '{}' },
	}) as unknown as TrackItem

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void }

function deferred<T>(): Deferred<T> {
	let resolve!: (value: T) => void
	const promise = new Promise<T>((res) => {
		resolve = res
	})
	return { promise, resolve }
}

beforeEach(() => {
	resetNitroPlayerMock()
	resolveTrackUrls.mockReset()
	updateQueueTracks.mockReset()
	clearPendingResume()
})

describe('updateTrackMediaInfo', () => {
	it('resolves URLs, updates the player and syncs the queue store', async () => {
		const track = createTrack('a', '')
		const updatedTrack = createTrack('a', 'https://cdn.example.com/a.mp3')
		resolveTrackUrls.mockResolvedValue([updatedTrack])

		await updateTrackMediaInfo([track])

		expect(resolveTrackUrls).toHaveBeenCalledWith([track], 'stream', undefined)
		expect(TrackPlayer.updateTracks).toHaveBeenCalledWith([updatedTrack])
		expect(updateQueueTracks).toHaveBeenCalledWith([updatedTrack])
	})

	it('does not update the player or queue store when aborted', async () => {
		const controller = new AbortController()
		resolveTrackUrls.mockImplementation(async () => {
			controller.abort()
			return [createTrack('a', 'https://cdn.example.com/a.mp3')]
		})

		await updateTrackMediaInfo([createTrack('a', '')], controller.signal)

		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
		expect(updateQueueTracks).not.toHaveBeenCalled()
	})

	it('concurrent calls both complete and each updates the player and queue store', async () => {
		const firstTracks = [createTrack('a', '')]
		const secondTracks = [createTrack('b', '')]
		const updatedFirst = [createTrack('a', 'https://cdn.example.com/a.mp3')]
		const updatedSecond = [createTrack('b', 'https://cdn.example.com/b.mp3')]

		const firstDeferred = deferred<TrackItem[]>()
		resolveTrackUrls
			.mockReturnValueOnce(firstDeferred.promise)
			.mockResolvedValueOnce(updatedSecond)

		const firstCall = updateTrackMediaInfo(firstTracks)
		await updateTrackMediaInfo(secondTracks)

		firstDeferred.resolve(updatedFirst)
		await firstCall

		expect(TrackPlayer.updateTracks).toHaveBeenCalledTimes(2)
		expect(updateQueueTracks).toHaveBeenCalledTimes(2)
	})
})

describe('resumeOnceResolved', () => {
	const playing = (id: string) =>
		TrackPlayer.getState.mockImplementation(
			async () => ({ currentTrack: createTrack(id) }) as never,
		)

	it('seeks once the waiting track gets its URL', async () => {
		playing('a')
		resolveTrackUrls.mockResolvedValue([createTrack('a')])
		resumeOnceResolved('a', 42)

		await updateTrackMediaInfo([createTrack('a', '')])
		await updateTrackMediaInfo([createTrack('a', '')])

		expect(TrackPlayer.seek.mock.calls).toEqual([[42]])
	})

	it('waits while only other tracks resolve', async () => {
		playing('a')
		resolveTrackUrls.mockResolvedValue([createTrack('b')])
		resumeOnceResolved('a', 42)

		await updateTrackMediaInfo([createTrack('b', '')])

		expect(TrackPlayer.seek).not.toHaveBeenCalled()
	})

	it('drops the position when another track is playing by then', async () => {
		playing('b')
		resolveTrackUrls.mockResolvedValue([createTrack('a')])
		resumeOnceResolved('a', 42)

		await updateTrackMediaInfo([createTrack('a', '')])

		expect(TrackPlayer.seek).not.toHaveBeenCalled()
	})

	it('is forgotten when cleared', async () => {
		playing('a')
		resolveTrackUrls.mockResolvedValue([createTrack('a')])
		resumeOnceResolved('a', 42)
		clearPendingResume()

		await updateTrackMediaInfo([createTrack('a', '')])

		expect(TrackPlayer.seek).not.toHaveBeenCalled()
	})
})

describe('onTracksNeedUpdate', () => {
	it('returns immediately and does not fetch media info when the tracks array is empty', async () => {
		await onTracksNeedUpdate([], 5)

		expect(resolveTrackUrls).not.toHaveBeenCalled()
		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
	})

	it('only resolves tracks up to the lookahead count, not the full list', async () => {
		const tracks = ['a', 'b', 'c', 'd', 'e'].map((id) => createTrack(id, ''))
		const updatedSlice = tracks.slice(0, 2).map((t) => ({ ...t, url: `https://cdn/${t.id}` }))
		resolveTrackUrls.mockResolvedValue(updatedSlice)

		await onTracksNeedUpdate(tracks, 2)

		expect(resolveTrackUrls).toHaveBeenCalledWith(tracks.slice(0, 2), 'stream', undefined)
	})

	it('passes all tracks when the lookahead equals or exceeds the track count', async () => {
		const tracks = ['a', 'b'].map((id) => createTrack(id, ''))
		resolveTrackUrls.mockResolvedValue(tracks)

		await onTracksNeedUpdate(tracks, 10)

		expect(resolveTrackUrls).toHaveBeenCalledWith(tracks, 'stream', undefined)
	})

	it('does not reject when resolving fails', async () => {
		resolveTrackUrls.mockRejectedValue(new Error('offline'))

		await onTracksNeedUpdate([createTrack('a', '')], 3)

		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
	})
})
