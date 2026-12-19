import { beforeEach, describe, expect, it, mock, spyOn, type Mock } from 'bun:test'
import { PlayerQueue, type TrackItem, TrackPlayer } from 'nitro-ui-player'
import { resetNitroPlayerMock } from '../../../../tests/mocks/nitro-ui-player'
import { toast } from 'nitro-ui-toasts'
import {
	BaseItemKind,
	ItemFields,
	ItemFilter,
	ItemSortBy,
} from '@jellyfin/sdk/lib/generated-client'

const getState = mock()
const setState = mock()
const setNewQueue = mock()
const setUnshuffledQueue = mock()
const getItems = mock()
const mapDtosToTracks = mock()
const ensureDownloadedTracks = mock(async () => [] as unknown[])
const getApi = mock((): unknown => ({}))
const getUser = mock((): unknown => ({ id: 'user-1' }))
const getLibrary = mock((): unknown => ({ musicLibraryId: 'music-1' }))
const getDeviceProfile = mock((): unknown => ({ deviceProfile: {} }))
const getLibraryState = mock((): unknown => ({ filters: { tracks: {} } }))

mock.module('../../../stores/player/queue', () => ({
	usePlayerQueueStore: { getState, setState },
	setNewQueue,
}))
mock.module('../../../utils/haptics', () => ({ applyHapticFeedback: mock() }))
mock.module('../../../stores/auth/utils', () => ({ getApi, getUser, getLibrary }))
mock.module('../../../stores/profile', () => ({
	useStreamingDeviceProfileStore: { getState: getDeviceProfile },
}))
mock.module('../../../stores/library', () => ({
	__esModule: true,
	default: { getState: getLibraryState },
}))
mock.module('../../../hooks/downloads/utils', () => ({ ensureDownloadedTracks }))
mock.module('../../../utils/mapping/item-to-track', () => ({ mapDtosToTracks }))
mock.module('@jellyfin/sdk/lib/utils/api', () => ({ getLibraryApi: () => ({ getItems }) }))

const { handleDeshuffle, handleLibraryShuffle, handleShuffle, toggleShuffle } =
	await import('../../controls/shuffle')

const createMockTracks = (count: number): TrackItem[] =>
	Array.from({ length: count }, (_, i) => ({
		url: `https://example.com/${i + 1}`,
		id: `track-${i + 1}`,
		title: `Track ${i + 1}`,
		artist: `Artist ${i + 1}`,
		album: `Album ${i + 1}`,
		duration: 420,
		sessionId: 'TEST_SESSION_ID',
		sourceType: 'stream',
		extraPayload: {
			item: JSON.stringify({
				Id: `${i + 1}`,
				Name: `Track ${i + 1}`,
				Artists: [`Artist ${i + 1}`],
			}),
			sourceType: 'stream',
			sessionId: 'TEST_SESSION_ID',
		},
	})) as unknown as TrackItem[]

const asMock = (fn: unknown) => fn as Mock<(...args: unknown[]) => unknown>
const asAsyncMock = (fn: unknown) => fn as Mock<(...args: unknown[]) => Promise<unknown>>

describe('Deshuffle Function', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		getState.mockReset()
		setState.mockReset()
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue('playlist-1')
	})

	it('shuffles natively and reads the new order back from the playlist', async () => {
		const [track1, track2, track3, track4] = createMockTracks(4)
		const nativeShuffledQueue = [track3, track4, track1, track2]

		getState.mockReturnValue({
			currentIndex: 2,
			queue: [track1, track2, track3, track4],
		})
		asMock(PlayerQueue.getPlaylist).mockReturnValue({
			id: 'playlist-1',
			name: 'Queue',
			tracks: nativeShuffledQueue,
		})

		const result = await handleShuffle()

		expect(PlayerQueue.shufflePlaylist).toHaveBeenCalledTimes(1)
		expect(PlayerQueue.shufflePlaylist).toHaveBeenCalledWith('playlist-1', {
			keepCurrentTrackFirst: true,
		})
		expect(PlayerQueue.removeTrackFromPlaylist).not.toHaveBeenCalled()
		expect(PlayerQueue.addTracksToPlaylist).not.toHaveBeenCalled()
		expect(result).toEqual({ currentIndex: 0, queue: nativeShuffledQueue })
		expect(setState).toHaveBeenCalledWith(expect.any(Function))
	})

	it('returns undefined and leaves the store alone when the native shuffle fails', async () => {
		const tracks = createMockTracks(3)

		getState.mockReturnValue({
			currentIndex: 0,
			queue: tracks,
		})
		asAsyncMock(PlayerQueue.shufflePlaylist).mockRejectedValue(new Error('boom'))

		const result = await handleShuffle()

		expect(result).toBeUndefined()
		expect(setState).not.toHaveBeenCalled()
	})

	it('restores original order around current track and returns original index', async () => {
		const [track1, track2, track3, track4] = createMockTracks(4)

		const shuffledQueue = [track3, track1, track4, track2]
		const originalQueue = [track1, track2, track3, track4]

		getState.mockReturnValue({
			currentIndex: 0,
			shuffled: true,
			unShuffledQueue: originalQueue,
			queue: shuffledQueue,
		})
		asAsyncMock(TrackPlayer.getActualQueue).mockResolvedValue(originalQueue)

		const result = await handleDeshuffle()

		expect(PlayerQueue.removeTracksFromPlaylist).toHaveBeenCalledTimes(1)
		expect(PlayerQueue.removeTracksFromPlaylist).toHaveBeenCalledWith('playlist-1', [
			track1.id,
			track4.id,
			track2.id,
		])

		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenNthCalledWith(
			1,
			'playlist-1',
			[track1, track2],
			0,
		)
		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenNthCalledWith(2, 'playlist-1', [track4])

		expect(setState).toHaveBeenCalledTimes(1)
		expect(setState).toHaveBeenCalledWith(expect.any(Function))
		expect(result).toEqual({
			currentIndex: 2,
			queue: originalQueue,
		})
	})

	it('returns existing queue when current track is not in original queue', async () => {
		const [track1, track2, track3, track4] = createMockTracks(4)
		const unknownCurrentTrack = {
			...track1,
			id: 'track-999',
		}
		const setIsQueuing = mock()

		getState.mockReturnValue({
			currentIndex: 0,
			shuffled: true,
			unShuffledQueue: [track1, track2, track3, track4],
			queue: [unknownCurrentTrack, track2, track3, track4],
			setIsQueuing,
		})

		const result = await handleDeshuffle()

		expect(PlayerQueue.removeTracksFromPlaylist).not.toHaveBeenCalled()
		expect(PlayerQueue.addTracksToPlaylist).not.toHaveBeenCalled()
		expect(setState).not.toHaveBeenCalled()
		expect(setIsQueuing).not.toHaveBeenCalled()
		expect(result).toEqual({
			currentIndex: 0,
			queue: [unknownCurrentTrack, track2, track3, track4],
		})
	})

	it('does not remove the playing track when it is queued more than once', async () => {
		const [track1, track2, track3] = createMockTracks(3)

		getState.mockReturnValue({
			currentIndex: 0,
			shuffled: true,
			unShuffledQueue: [track1, track2, track3, track1],
			queue: [track1, track3, track1, track2],
		})

		await handleDeshuffle()

		expect(PlayerQueue.removeTracksFromPlaylist).toHaveBeenCalledWith('playlist-1', [
			track3.id,
			track2.id,
		])
	})
})

describe('toggleShuffle', () => {
	beforeEach(() => {
		resetNitroPlayerMock()
		getState.mockReset()
		setState.mockReset()
		asMock(PlayerQueue.getCurrentPlaylistId).mockReturnValue('playlist-1')
	})

	const tracks = [
		{ id: 'a', url: 'a' },
		{ id: 'b', url: 'b' },
	] as TrackItem[]

	it('flips shuffled before the native work resolves', async () => {
		let resolveShuffle: () => void = () => {}
		asAsyncMock(PlayerQueue.shufflePlaylist).mockReturnValue(
			new Promise<void>((resolve) => (resolveShuffle = resolve)),
		)
		asMock(PlayerQueue.getPlaylist).mockReturnValue({ tracks })
		getState.mockReturnValue({
			shuffled: false,
			currentIndex: 0,
			queue: tracks,
		})

		const pending = toggleShuffle()

		expect(setState).toHaveBeenNthCalledWith(1, { shuffled: true })

		resolveShuffle()
		await pending
	})

	it('rolls shuffled back when the native work fails', async () => {
		asAsyncMock(PlayerQueue.shufflePlaylist).mockRejectedValue(new Error('boom'))
		getState.mockReturnValue({
			shuffled: false,
			currentIndex: 0,
			queue: tracks,
		})

		await toggleShuffle()

		expect(setState).toHaveBeenNthCalledWith(1, { shuffled: true })
		expect(setState).toHaveBeenLastCalledWith({ shuffled: false })
	})

	it('keeps the flipped icon when there is nothing to shuffle', async () => {
		const show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')
		getState.mockReturnValue({ shuffled: false, currentIndex: 0, queue: [tracks[0]] })

		await toggleShuffle()

		expect(show).toHaveBeenCalledWith({ title: 'Nothing to shuffle', preset: 'info' })
		expect(setState).toHaveBeenCalledTimes(1)
		expect(setState).toHaveBeenCalledWith({ shuffled: true })
		expect(PlayerQueue.shufflePlaylist).not.toHaveBeenCalled()
	})
})

describe('handleLibraryShuffle', () => {
	const show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')

	beforeEach(() => {
		resetNitroPlayerMock()
		show.mockClear()
		getItems.mockReset()
		getItems.mockResolvedValue({ data: { Items: [] } })
		mapDtosToTracks.mockReset()
		setNewQueue.mockReset()
		setUnshuffledQueue.mockReset()
		getState.mockReturnValue({ setUnshuffledQueue })
		ensureDownloadedTracks.mockResolvedValue([])
		getApi.mockReturnValue({})
		getLibraryState.mockReturnValue({ filters: { tracks: {} } })
	})

	const baseRequest = {
		parentId: 'music-1',
		userId: 'user-1',
		includeItemTypes: [BaseItemKind.Audio],
		recursive: true,
		sortBy: [ItemSortBy.Random],
		limit: 50,
		enableUserData: true,
		fields: [
			ItemFields.MediaSources,
			ItemFields.ParentId,
			ItemFields.Path,
			ItemFields.SortName,
			ItemFields.Chapters,
		],
	}

	it('shows an error toast without an api', async () => {
		getApi.mockReturnValue(undefined)

		await handleLibraryShuffle()

		expect(show).toHaveBeenCalledWith({
			title: 'Unable to fetch random tracks',
			preset: 'error',
		})
		expect(getItems).not.toHaveBeenCalled()
	})

	it('requests random audio without filters', async () => {
		await handleLibraryShuffle()

		expect(getItems).toHaveBeenCalledWith({
			...baseRequest,
			filters: undefined,
			genreIds: undefined,
			years: undefined,
		})
		expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
		expect(show).not.toHaveBeenCalled()
	})

	it('passes the favourite, unplayed, genre and year filters', async () => {
		getLibraryState.mockReturnValue({
			filters: {
				tracks: {
					isFavorites: true,
					isUnplayed: true,
					genreIds: ['g1'],
					yearMin: 1999,
					yearMax: 2001,
				},
			},
		})

		await handleLibraryShuffle()

		expect(getItems).toHaveBeenCalledWith({
			...baseRequest,
			filters: [ItemFilter.IsFavorite, ItemFilter.IsUnplayed],
			genreIds: ['g1'],
			years: [1999, 2000, 2001],
		})
	})

	it('drops the years when the range is inverted', async () => {
		getLibraryState.mockReturnValue({
			filters: { tracks: { genreIds: [], yearMin: 2001, yearMax: 1999 } },
		})

		await handleLibraryShuffle()

		expect(getItems).toHaveBeenCalledWith({
			...baseRequest,
			filters: undefined,
			genreIds: undefined,
			years: undefined,
		})
	})

	it('loads the random tracks into a Library Shuffle playlist', async () => {
		const tracks = createMockTracks(3)
		getItems.mockResolvedValue({ data: { Items: [{ Id: '1' }, { Id: '2' }, { Id: '3' }] } })
		mapDtosToTracks.mockReturnValue(tracks)
		asAsyncMock(PlayerQueue.createPlaylist).mockResolvedValue('shuffle-1')

		const result = await handleLibraryShuffle()

		expect(setUnshuffledQueue).toHaveBeenCalledWith(tracks)
		expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('Library Shuffle')
		expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith('shuffle-1', tracks)
		expect(PlayerQueue.loadPlaylist).toHaveBeenCalledWith('shuffle-1')
		expect(TrackPlayer.skipToIndex).not.toHaveBeenCalled()
		expect(PlayerQueue.deletePlaylist).not.toHaveBeenCalled()
		expect(setNewQueue).toHaveBeenCalledWith(tracks, 'Library Shuffle', 0, true)
		expect(result).toEqual({ currentIndex: 0, queue: tracks })
	})

	it('shows an info toast when the downloaded filter has no downloads', async () => {
		getLibraryState.mockReturnValue({ filters: { tracks: { isDownloaded: true } } })

		await handleLibraryShuffle()

		expect(show).toHaveBeenCalledWith({
			title: 'No downloaded tracks available',
			preset: 'info',
		})
		expect(getItems).not.toHaveBeenCalled()
	})
})
