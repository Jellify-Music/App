import { beforeEach, describe, expect, it } from 'bun:test'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'

const { storage } = await import('../../constants/storage')
const { default: useLibraryStore } = await import('../library')

const initial = useLibraryStore.getState()

beforeEach(() => {
	useLibraryStore.setState(initial, true)
	storage.clearAll()
})

describe('library store defaults', () => {
	it('sorts by name, artists by sort name, ascending', () => {
		const { sortBy, sortDescending } = useLibraryStore.getState()
		expect(sortBy).toEqual({
			tracks: ItemSortBy.Name,
			albums: ItemSortBy.Name,
			artists: ItemSortBy.SortName,
		})
		expect(sortDescending).toEqual({ tracks: false, albums: false, artists: false })
	})

	it('starts with the upstream filter defaults', () => {
		expect(useLibraryStore.getState().filters).toEqual({
			tracks: {
				isFavorites: undefined,
				isDownloaded: false,
				isUnplayed: undefined,
				genreIds: undefined,
				yearMin: undefined,
				yearMax: undefined,
			},
			albums: { isFavorites: undefined, yearMin: undefined, yearMax: undefined },
			artists: { isFavorites: undefined },
		})
	})
})

describe('sorting', () => {
	it('sets sort per tab', () => {
		const s = useLibraryStore.getState()
		s.setSortBy('albums', ItemSortBy.DateCreated)
		s.setSortDescending('albums', true)
		expect(useLibraryStore.getState().getSortBy('albums')).toBe(ItemSortBy.DateCreated)
		expect(useLibraryStore.getState().getSortDescending('albums')).toBe(true)
		expect(useLibraryStore.getState().getSortBy('tracks')).toBe(ItemSortBy.Name)
		expect(useLibraryStore.getState().getSortDescending('tracks')).toBe(false)
	})

	it('reads legacy scalar values', () => {
		useLibraryStore.setState({
			sortBy: ItemSortBy.Random as never,
			sortDescending: true as never,
		})
		expect(useLibraryStore.getState().getSortBy('artists')).toBe(ItemSortBy.Random)
		expect(useLibraryStore.getState().getSortDescending('artists')).toBe(true)
	})

	it('rebuilds per-tab objects when writing over legacy scalars', () => {
		useLibraryStore.setState({
			sortBy: ItemSortBy.Random as never,
			sortDescending: true as never,
		})
		useLibraryStore.getState().setSortBy('tracks', ItemSortBy.Album)
		useLibraryStore.getState().setSortDescending('tracks', true)
		expect(useLibraryStore.getState().sortBy).toEqual({
			tracks: ItemSortBy.Album,
			albums: ItemSortBy.Name,
			artists: ItemSortBy.SortName,
		})
		expect(useLibraryStore.getState().sortDescending).toEqual({
			tracks: true,
			albums: false,
			artists: false,
		})
	})

	it('falls back when a tab is missing', () => {
		useLibraryStore.setState({
			sortBy: { tracks: ItemSortBy.Album } as never,
			sortDescending: {} as never,
		})
		expect(useLibraryStore.getState().getSortBy('albums')).toBe(ItemSortBy.Name)
		expect(useLibraryStore.getState().getSortDescending('albums')).toBe(false)
	})
})

describe('filters', () => {
	it('merges partial filters per tab', () => {
		const s = useLibraryStore.getState()
		s.setTracksFilters({ isFavorites: true, genreIds: ['a'] })
		s.setAlbumsFilters({ yearMin: 1990 })
		s.setArtistsFilters({ isFavorites: false })
		const { filters } = useLibraryStore.getState()
		expect(filters.tracks).toMatchObject({
			isFavorites: true,
			genreIds: ['a'],
			isDownloaded: false,
		})
		expect(filters.albums.yearMin).toBe(1990)
		expect(filters.artists.isFavorites).toBe(false)
	})

	it('getFiltersForTab lowercases the tab name', () => {
		useLibraryStore.getState().setAlbumsFilters({ yearMax: 2000 })
		expect(useLibraryStore.getState().getFiltersForTab('Albums').yearMax).toBe(2000)
	})
})

describe('persistence', () => {
	it('persists under library-store', () => {
		useLibraryStore.getState().setSortBy('tracks', ItemSortBy.Album)
		const saved = JSON.parse(storage.getString('library-store')!)
		expect(saved.state.sortBy.tracks).toBe(ItemSortBy.Album)
		expect(saved.version).toBe(0)
	})
})
