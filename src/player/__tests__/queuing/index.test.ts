import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { TrackItem } from 'nitro-ui-player'
import { PlayerQueue, TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'
import Toast from '../../../components/Toast/toast-ref'
import { QueuingType } from '../../../enums/queuing-type'

const getQueueState = mock()
const setNewQueue = mock()
const mapDtoToTrack = mock()
const mapDtosToTracks = mock()
const filterTracksOnNetworkStatus = mock()
const getNetworkState = mock()
const applyHapticFeedback = mock()
const resolveTrackUrls = mock()
const updateTrackMediaInfo = mock()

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
mock.module('../../../utils/fetching/track-media-info', () => ({
	__esModule: true,
	default: resolveTrackUrls,
}))
mock.module('../../../services/player/utils/track-media-info', () => ({ updateTrackMediaInfo }))
mock.module('react-native-uuid', () => ({ default: { v4: mock(() => 'test-uuid') } }))

const { loadNewQueue, addToQueue } = await import('../../queuing')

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

	it('does not call updateTrackMediaInfo directly when starting track URL is empty (resolved by native onTracksNeedUpdate)', async () => {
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

		expect(resolveTrackUrls).not.toHaveBeenCalled()
		expect(updateTrackMediaInfo).not.toHaveBeenCalled()
	})

	it('does not call updateTrackMediaInfo for a downloaded starting track that already has a local URL', async () => {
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

		expect(resolveTrackUrls).not.toHaveBeenCalled()
		expect(updateTrackMediaInfo).not.toHaveBeenCalled()
	})

	it('does not call updateTrackMediaInfo directly when all track URLs are empty (resolved by native onTracksNeedUpdate)', async () => {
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

		expect(updateTrackMediaInfo).not.toHaveBeenCalled()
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

describe('Queue - addToQueue', () => {
	let toastShow: ReturnType<typeof spyOn>
	let consoleError: ReturnType<typeof spyOn>
	const setQueueState = mock()

	const asMock = (fn: unknown) => fn as ReturnType<typeof mock>
	const queueState = (currentIndex: number | undefined, ids: string[]) => {
		const queue = ids.map((id) => createTrackItem(id, `https://example.com/${id}.mp3`))
		getQueueState.mockReturnValue({
			currentIndex,
			queue,
			unShuffledQueue: queue,
			setUnshuffledQueue: mock(),
		})
		asMock(TrackPlayer.getActualQueue).mockResolvedValue(queue)
		return queue
	}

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
			setQueueState,
		])
			fn.mockReset()

		getNetworkState.mockReturnValue({ networkStatus: 'ONLINE' })
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue('playlist-1')
		mapDtosToTracks.mockImplementation((items: BaseItemDto[]) =>
			items.map((item) => createTrackItem(item.Id!, `https://example.com/${item.Id}.mp3`)),
		)
		toastShow = spyOn(Toast, 'show').mockImplementation(() => {})
		consoleError = spyOn(console, 'error').mockImplementation(() => {})
	})

	afterEach(() => {
		toastShow.mockRestore()
		consoleError.mockRestore()
	})

	it('reorders existing tracks when added with PlayNext', async () => {
		queueState(0, ['a', 'b'])

		await addToQueue({ tracks: [createDto('b')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.reorderTrackInPlaylist).toHaveBeenCalledWith('playlist-1', 'b', 1)
	})

	it('passes every track to PlayNext without filtering', async () => {
		queueState(0, ['a'])

		await addToQueue({ tracks: [createDto('b')], queuingType: QueuingType.PlayNext })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
			'playlist-1',
			[expect.objectContaining({ id: 'b' })],
			1,
		)
	})

	it.each([QueuingType.PlayLater, QueuingType.AddToUpNext, undefined])(
		'only adds tracks that are not yet queued (%s)',
		async (queuingType) => {
			queueState(0, ['a'])

			await addToQueue({ tracks: [createDto('a'), createDto('b')], queuingType })

			expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('playlist-1', [
				expect.objectContaining({ id: 'b' }),
			])
		},
	)

	it('still adds an empty list and shows "Playing later" when everything is queued', async () => {
		queueState(0, ['a'])

		await addToQueue({ tracks: [createDto('a')], queuingType: QueuingType.PlayLater })

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('playlist-1', [])
		expect(toastShow).toHaveBeenCalledWith({ text1: 'Playing later', type: 'success' })
	})

	it.each([QueuingType.PlayNext, QueuingType.PlayLater])(
		'starts a new queue when the queue is empty (%s)',
		async (queuingType) => {
			asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue(null)
			asMock(PlayerQueue.createPlaylist).mockResolvedValue('playlist-new')
			asMock(TrackPlayer.getActualQueue).mockResolvedValue([])
			getQueueState.mockReturnValue({ setUnshuffledQueue: mock() })
			filterTracksOnNetworkStatus.mockImplementation(
				(_status: string, tracks: BaseItemDto[]) => tracks,
			)

			await addToQueue({ tracks: [createDto('a'), createDto('b')], queuingType })

			expect(PlayerQueue.createPlaylist).toHaveBeenCalled()
			expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('playlist-new', [
				expect.objectContaining({ id: 'a' }),
				expect.objectContaining({ id: 'b' }),
			])
			expect(PlayerQueue.loadPlaylist).toHaveBeenCalledWith('playlist-new', 0)
			expect(TrackPlayer.play).toHaveBeenCalled()
			expect(toastShow).toHaveBeenCalledWith({
				text1: queuingType === QueuingType.PlayNext ? 'Playing next' : 'Playing later',
				type: 'success',
			})
		},
	)

	it('shows the success toast and haptic', async () => {
		queueState(0, ['z'])

		await addToQueue({ tracks: [createDto('a')], queuingType: QueuingType.PlayNext })

		expect(toastShow).toHaveBeenCalledWith({ text1: 'Playing next', type: 'success' })
		expect(applyHapticFeedback).toHaveBeenCalledWith('success')
	})

	it.each([
		[QueuingType.PlayNext, 'Failed to play next'],
		[QueuingType.PlayLater, 'Failed to play later'],
	])('shows an error toast and haptic on failure (%s)', async (queuingType, text1) => {
		queueState(0, ['z'])
		asMock(PlayerQueue.getCurrentPlaylistId).mockRejectedValue(new Error('Test error'))

		await addToQueue({ tracks: [createDto('a')], queuingType })

		expect(toastShow).toHaveBeenCalledWith({
			text1,
			type: 'error',
			text2: 'Test error',
			onPress: expect.any(Function),
		})
		expect(applyHapticFeedback).toHaveBeenCalledWith('error')
		expect(applyHapticFeedback).not.toHaveBeenCalledWith('success')
	})
})
