import { beforeEach, describe, expect, it, mock } from 'bun:test'

type Options = {
	queryKey: unknown[]
	queryFn: (ctx: { pageParam: number; signal?: AbortSignal }) => Promise<unknown[]>
	getNextPageParam: (
		last: unknown[],
		all: unknown[][],
		param: number,
		params: number[],
	) => unknown
	select: (data: { pages: unknown[][]; pageParams: number[] }) => unknown
	initialPageParam: number
	getPreviousPageParam: (first: unknown[], all: unknown[][], param: number) => unknown
}

let captured: Options | undefined
const fetchTracks = mock((..._args: unknown[]) => Promise.resolve([{ Id: 'remote' }]))
let downloads: { originalTrack: unknown }[] = []
const track = (item: Record<string, unknown>) => ({
	originalTrack: { extraPayload: { item: JSON.stringify(item) } },
})

const actualQuery = await import('@tanstack/react-query')
mock.module('@tanstack/react-query', () => ({
	...actualQuery,
	useInfiniteQuery: (options: Options) => {
		captured = options
		return {}
	},
}))
mock.module('nitro-ui-player', () => ({
	useDownloadedTracks: () => ({ downloadedTracks: downloads }),
}))
mock.module('../../../queries/track/utils', () => ({ default: fetchTracks }))
mock.module('../../../../stores/auth', () => ({
	useJellifyLibrary: () => [{ musicLibraryId: 'lib' }],
}))
mock.module('../../../../stores/auth/utils', () => ({
	getApi: () => ({ api: true }),
	getUser: () => ({ id: 'user-1' }),
}))
mock.module('../../../queries/user-data/cache', () => ({
	getIsFavoriteFromCache: (item: { UserData?: { IsFavorite?: boolean } }) =>
		item.UserData?.IsFavorite ?? false,
}))

// The page a letter jump starts the list at, read through the store's selector like the real hook.
let startPage = 0
mock.module('../../../queries/track/letter-index', () => ({
	useTracksStartPage: (selector: (state: { startPage: number }) => unknown) =>
		selector({ startPage }),
}))

const { default: actualStore } = await import('../../../../stores/library')
mock.module('../../../../stores/library', () => ({
	default: Object.assign(
		(selector: (state: ReturnType<typeof actualStore.getState>) => unknown) =>
			selector(actualStore.getState()),
		actualStore,
	),
}))

const { default: useTracks, useArtistTracks } = await import('../../../queries/track')
const useLibraryStore = actualStore

const initialState = useLibraryStore.getState()
beforeEach(() => {
	captured = undefined
	startPage = 0
	downloads = []
	fetchTracks.mockClear()
	useLibraryStore.setState(initialState, true)
})

describe('useTracks', () => {
	it('fetches pages from the server with library defaults', async () => {
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		const page = await captured!.queryFn({ pageParam: 1, signal: undefined })
		expect(page).toEqual([{ Id: 'remote' }])
		expect(fetchTracks.mock.calls[0].slice(1, 3)).toEqual([
			{ id: 'user-1' },
			{ musicLibraryId: 'lib' },
		])
		expect(fetchTracks.mock.calls[0].slice(3)).toEqual([
			1,
			undefined,
			false,
			'Name',
			'Ascending',
			undefined,
			undefined,
			undefined,
			undefined,
			undefined,
		])
	})

	it('starts at page 0 and has no earlier page without a letter jump', () => {
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		expect(captured!.initialPageParam).toBe(0)
		expect(captured!.getPreviousPageParam([], [], 0)).toBeUndefined()
		expect(captured!.queryKey.some((part) => String(part).startsWith('start:'))).toBe(false)
	})

	it('starts at the page a letter jump chose and pages back from it', () => {
		startPage = 6
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		expect(captured!.initialPageParam).toBe(6)
		expect(captured!.queryKey).toContain('start:6')
		expect(captured!.getPreviousPageParam([], [], 6)).toBe(5)
		expect(captured!.getPreviousPageParam([], [], 1)).toBe(0)
		expect(captured!.getPreviousPageParam([], [], 0)).toBeUndefined()
	})

	it('ignores a letter jump for downloaded tracks', () => {
		startPage = 6
		useLibraryStore.getState().setTracksFilters({ isDownloaded: true })
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		expect(captured!.initialPageParam).toBe(0)
	})

	it('requests another page only when the last page is full', () => {
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		const next = captured!.getNextPageParam
		expect(next(new Array(400), [], 3, [])).toBe(4)
		expect(next(new Array(399), [], 3, [])).toBeUndefined()
	})

	it('serves downloaded tracks filtered by year, sorted and favourited', async () => {
		downloads = [
			track({ Id: '1', Name: 'b', ProductionYear: 2001, UserData: { IsFavorite: true } }),
			track({ Id: '2', Name: 'a', ProductionYear: 2000, UserData: { IsFavorite: true } }),
			track({ Id: '3', Name: 'c', ProductionYear: 1980 }),
			track({ Id: '4', Name: 'd' }),
		]
		useLibraryStore
			.getState()
			.setTracksFilters({ isDownloaded: true, yearMin: 1990, isFavorites: true })
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		const page = (await captured!.queryFn({ pageParam: 0 })) as { Id: string }[]
		expect(page.map((item) => item.Id)).toEqual(['2', '1'])
		expect(captured!.getNextPageParam(page, [], 0, [])).toBeUndefined()
		expect(fetchTracks).not.toHaveBeenCalled()
		expect(captured!.queryKey).toContain('true - 4')
	})

	it('sorts downloaded tracks descending by play count', async () => {
		downloads = [
			track({ Id: '1', UserData: { PlayCount: 1 } }),
			track({ Id: '2', UserData: { PlayCount: 5 } }),
		]
		useLibraryStore.getState().setTracksFilters({ isDownloaded: true })
		useLibraryStore.getState().setSortBy('tracks', 'PlayCount' as never)
		useTracks('PlayCount' as never, 'Descending' as never, undefined, undefined)
		const page = (await captured!.queryFn({ pageParam: 0 })) as { Id: string }[]
		expect(page.map((item) => item.Id)).toEqual(['2', '1'])
	})

	it('prefers explicit favourite and unplayed params over the library filters', () => {
		useLibraryStore.getState().setTracksFilters({ isFavorites: true, isUnplayed: true })
		useTracks('Name' as never, 'Ascending' as never, false, false)
		expect(captured!.queryKey).toContain('favorites:false')
		expect(captured!.queryKey).toContain('unplayed:false')
	})

	it('drops genre ids from the key in downloaded mode', () => {
		useLibraryStore.getState().setTracksFilters({ isDownloaded: true, genreIds: ['g'] })
		useTracks('Name' as never, 'Ascending' as never, undefined, undefined)
		expect(captured!.queryKey.some((part) => String(part).startsWith('genres:'))).toBe(false)
	})
})

describe('useArtistTracks', () => {
	it('fetches the artist tracks with the artist id', async () => {
		useArtistTracks('artist-1', 'Album' as never, 'Descending' as never, true, false)
		await captured!.queryFn({ pageParam: 2 })
		expect(fetchTracks.mock.calls[0].slice(3)).toEqual([
			2,
			true,
			false,
			'Album',
			'Descending',
			'artist-1',
		])
		expect(captured!.queryKey.slice(2, 4)).toEqual(['favorites:true', 'unplayed:false'])
		expect(captured!.queryKey).toContain('artist-1')
	})

	it('pages while the last page is full and tolerates a missing page', () => {
		useArtistTracks('artist-1')
		const next = captured!.getNextPageParam
		expect(next(new Array(400), [], 0, [])).toBe(1)
		expect(next(undefined as never, [], 0, [])).toBeUndefined()
	})
})
