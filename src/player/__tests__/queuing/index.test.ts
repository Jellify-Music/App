import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { TrackItem } from 'nitro-ui-player'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'

const getQueueState = mock()
const setNewQueue = mock()
const mapDtoToTrack = mock()
const mapDtosToTracks = mock()
const filterTracksOnNetworkStatus = mock()
const getNetworkState = mock()
const applyHapticFeedback = mock()

mock.module('../../../stores/player/queue', () => ({
	usePlayerQueueStore: { getState: getQueueState, setState: mock() },
	setNewQueue,
}))
mock.module('../../../utils/mapping/item-to-track', () => ({ mapDtoToTrack, mapDtosToTracks }))
mock.module('../../utils/queue', () => ({
	clearPlaylists: mock(async () => undefined),
	filterTracksOnNetworkStatus,
}))
mock.module('../../../stores/network', () => ({ useNetworkStore: { getState: getNetworkState } }))
mock.module('../../../hooks/downloads/utils', () => ({
	ensureDownloadedTracks: mock(async () => []),
}))
mock.module('../../../utils/haptics', () => ({ applyHapticFeedback }))
mock.module('react-native-uuid', () => ({ default: { v4: mock(() => 'test-uuid') } }))

const { loadNewQueue } = await import('../../queuing')

const createDto = (id: string): BaseItemDto =>
	({ Id: id, Name: `Track ${id}`, RunTimeTicks: 1_800_000_000 }) as BaseItemDto

const createTrackItem = (id: string, url = ''): TrackItem =>
	({
		id,
		title: `Track ${id}`,
		artist: 'Artist',
		album: 'Album',
		duration: 180,
		url,
		extraPayload: { sessionId: '', mediaSourceInfo: '{}', item: '{}' },
	}) as unknown as TrackItem

describe('Queue - loadNewQueue', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		for (const fn of [
			getQueueState,
			setNewQueue,
			mapDtoToTrack,
			mapDtosToTracks,
			filterTracksOnNetworkStatus,
			getNetworkState,
			applyHapticFeedback,
		])
			fn.mockReset()

		getQueueState.mockReturnValue({ setUnshuffledQueue: mock(), setIsQueuing: mock() })
		getNetworkState.mockReturnValue({ networkStatus: 'ONLINE' })
		;(PlayerQueue.createPlaylist as ReturnType<typeof mock>).mockResolvedValue(
			'test-playlist-id',
		)
		mapDtosToTracks.mockImplementation((items: BaseItemDto[]) =>
			items.map((item) => mapDtoToTrack(item)),
		)
	})

	it('does not call skipToIndex when starting index is 0', async () => {
		const dto = createDto('a')
		filterTracksOnNetworkStatus.mockReturnValue([dto])
		mapDtoToTrack.mockReturnValue(createTrackItem('a', 'https://example.com/a.mp3'))

		await loadNewQueue({
			track: dto,
			index: 0,
			tracklist: [dto],
			queue: 'Library',
			startPlayback: false,
		})

		expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
	})

	it('does not call skipToIndex for a non-zero starting index', async () => {
		const dtos = [createDto('a'), createDto('b'), createDto('c')]
		const tracks = dtos.map((d) => createTrackItem(d.Id!, `https://example.com/${d.Id}.mp3`))
		filterTracksOnNetworkStatus.mockReturnValue(dtos)
		mapDtoToTrack.mockImplementation((dto: BaseItemDto) => tracks.find((t) => t.id === dto.Id))

		await loadNewQueue({
			track: dtos[2],
			index: 2,
			tracklist: dtos,
			queue: 'Library',
			startPlayback: false,
		})

		expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
	})

	it('does not resolve URLs directly when starting track URL is empty (resolved by native onTracksNeedUpdate)', async () => {
		const dto = createDto('a')
		filterTracksOnNetworkStatus.mockReturnValue([dto])
		mapDtoToTrack.mockReturnValue(createTrackItem('a', ''))

		await loadNewQueue({
			track: dto,
			index: 0,
			tracklist: [dto],
			queue: 'Library',
			startPlayback: false,
		})

		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
	})

	it('does not resolve URLs directly for a downloaded starting track that already has a local URL', async () => {
		const dto = createDto('a')
		filterTracksOnNetworkStatus.mockReturnValue([dto])
		mapDtoToTrack.mockReturnValue(createTrackItem('a', 'file:///local/path/a.mp3'))

		await loadNewQueue({
			track: dto,
			index: 0,
			tracklist: [dto],
			queue: 'Library',
			startPlayback: false,
		})

		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
	})

	it('does not resolve URLs directly when all track URLs are empty (resolved by native onTracksNeedUpdate)', async () => {
		const dtos = [createDto('a'), createDto('b')]
		const trackA = createTrackItem('a', '')
		const trackB = createTrackItem('b', '')
		filterTracksOnNetworkStatus.mockReturnValue(dtos)
		mapDtoToTrack.mockImplementation((dto: BaseItemDto) => (dto.Id === 'a' ? trackA : trackB))

		await loadNewQueue({
			track: dtos[0],
			index: 0,
			tracklist: dtos,
			queue: 'Library',
			startPlayback: false,
		})

		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
		expect(setNewQueue).toHaveBeenCalledWith(
			expect.arrayContaining([
				expect.objectContaining({ id: 'a', url: '' }),
				expect.objectContaining({ id: 'b', url: '' }),
			]),
			'Library',
			0,
			false,
		)
	})

	it('passes mapped tracks directly to setNewQueue', async () => {
		const dtos = [createDto('a'), createDto('b')]
		const trackA = createTrackItem('a', 'https://example.com/a.mp3')
		const trackB = createTrackItem('b', '')
		filterTracksOnNetworkStatus.mockReturnValue(dtos)
		mapDtoToTrack.mockImplementation((dto: BaseItemDto) => (dto.Id === 'a' ? trackA : trackB))

		await loadNewQueue({
			track: dtos[0],
			index: 0,
			tracklist: dtos,
			queue: 'Library',
			startPlayback: false,
		})

		expect(setNewQueue).toHaveBeenCalledWith(
			expect.arrayContaining([
				expect.objectContaining({ id: 'a', url: 'https://example.com/a.mp3' }),
				expect.objectContaining({ id: 'b', url: '' }),
			]),
			'Library',
			0,
			false,
		)
	})

	it('passes the correct start index to loadPlaylist for non-zero starting index', async () => {
		const dtos = [createDto('a'), createDto('b'), createDto('c')]
		const tracks = dtos.map((d) => createTrackItem(d.Id!, `https://example.com/${d.Id}.mp3`))
		filterTracksOnNetworkStatus.mockReturnValue(dtos)
		mapDtoToTrack.mockImplementation((dto: BaseItemDto) => tracks.find((t) => t.id === dto.Id))

		await loadNewQueue({
			track: dtos[2],
			index: 2,
			tracklist: dtos,
			queue: 'Library',
			startPlayback: false,
		})

		expect(PlayerQueue.loadPlaylist).toHaveBeenCalledWith(expect.any(String), 2)
	})

	it('calls TrackPlayer.play() when startPlayback is true', async () => {
		const dto = createDto('a')
		filterTracksOnNetworkStatus.mockReturnValue([dto])
		mapDtoToTrack.mockReturnValue(createTrackItem('a', 'https://example.com/a.mp3'))

		await loadNewQueue({
			track: dto,
			index: 0,
			tracklist: [dto],
			queue: 'Library',
			startPlayback: true,
		})

		expect(TrackPlayer.play).toHaveBeenCalled()
	})

	it('calls TrackPlayer.play() after setNewQueue so the queue is ready before playback starts', async () => {
		const callOrder: string[] = []
		const dto = createDto('a')
		filterTracksOnNetworkStatus.mockReturnValue([dto])
		mapDtoToTrack.mockReturnValue(createTrackItem('a', 'https://example.com/a.mp3'))
		setNewQueue.mockImplementation(() => {
			callOrder.push('setNewQueue')
		})
		;(TrackPlayer.play as ReturnType<typeof mock>).mockImplementation(async () => {
			callOrder.push('play')
		})

		await loadNewQueue({
			track: dto,
			index: 0,
			tracklist: [dto],
			queue: 'Library',
			startPlayback: true,
		})

		expect(callOrder).toEqual(['setNewQueue', 'play'])
	})

	it('does not call TrackPlayer.play() when startPlayback is false', async () => {
		const dto = createDto('a')
		filterTracksOnNetworkStatus.mockReturnValue([dto])
		mapDtoToTrack.mockReturnValue(createTrackItem('a', 'https://example.com/a.mp3'))

		await loadNewQueue({
			track: dto,
			index: 0,
			tracklist: [dto],
			queue: 'Library',
			startPlayback: false,
		})

		expect(TrackPlayer.play).not.toHaveBeenCalled()
	})
})
