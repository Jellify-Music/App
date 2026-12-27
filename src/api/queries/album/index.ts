import { QueryKeys } from '../../../enums/query-keys'
import { type InfiniteData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order'
import { fetchAlbums } from './utils/album'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import flattenInfiniteQueryPages from '../../../utils/query-selectors'
import { ApiLimits, MaxPages } from '../../../configs/querying/index.config'
import { queryClient } from '../../client'
import { getApi, getUser } from '../../../stores/auth/utils'
import { useJellifyLibrary } from '../../../stores/auth'
import useLibraryStore from '../../../stores/library'
import { fetchAlbumDiscs } from '../item'
import { QueryAges } from '../../../constants/durations'
import { Api } from '@jellyfin/sdk/lib/api'
import { AlbumDiscsQueryKey } from './keys'
import { AlbumQuery, RecentlyAddedQuery } from './queries'
import { MusicLibraryQueryKey } from '../libraries/keys'
import { useStartPageOf } from '../better-jellify/letter-index'
import { startPageKey, startPageOptions } from '../better-jellify/start-page'

export const useAlbum = (album: BaseItemDto) => useQuery(AlbumQuery(album))

/**
 * The Library's albums, in pages.
 *
 * @param listId The Albums list this is, from libraryListId. A letter jump on it starts the list at
 * the jump's page.
 */
const useAlbums = (listId?: string) => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	const albumFilters = useLibraryStore((state) => state.filters.albums)
	const rawAlbumSortBy = useLibraryStore((state) => state.sortBy.albums) ?? ItemSortBy.SortName
	const albumSortByOptions = [
		ItemSortBy.Name,
		ItemSortBy.SortName,
		ItemSortBy.Album,
		ItemSortBy.Artist,
		ItemSortBy.PlayCount,
		ItemSortBy.DateCreated,
		ItemSortBy.PremiereDate,
	] as ItemSortBy[]
	const librarySortBy = albumSortByOptions.includes(rawAlbumSortBy as ItemSortBy)
		? (rawAlbumSortBy as ItemSortBy)
		: ItemSortBy.Album
	const sortDescending = useLibraryStore((state) => state.sortDescending.albums) ?? false
	const isFavorites = albumFilters.isFavorites
	const yearMin = albumFilters.yearMin
	const yearMax = albumFilters.yearMax

	// Add letter sections when sorting by name/album/artist (for A-Z selector)
	const isSortByLetter =
		librarySortBy === ItemSortBy.Name ||
		librarySortBy === ItemSortBy.SortName ||
		librarySortBy === ItemSortBy.Album

	const selectAlbums = (data: InfiniteData<BaseItemDto[], unknown>) => {
		if (!isSortByLetter) return data.pages.flatMap((page) => page)
		return flattenInfiniteQueryPages(data)
	}

	const startPage = useStartPageOf('albums', listId)

	const queryKey = [
		QueryKeys.InfiniteAlbums,
		isFavorites,
		MusicLibraryQueryKey(library?.musicLibraryId),
		librarySortBy,
		sortDescending,
		yearMin,
		yearMax,
		...startPageKey(startPage),
	]

	return useInfiniteQuery({
		queryKey,
		queryFn: ({ pageParam, signal }) =>
			fetchAlbums(
				api,
				user,
				library,
				pageParam,
				isFavorites,
				[librarySortBy ?? ItemSortBy.SortName],
				[sortDescending ? SortOrder.Descending : SortOrder.Ascending],
				yearMin,
				yearMax,
				signal,
			),
		select: selectAlbums,
		maxPages: MaxPages.Library,
		getNextPageParam: (lastPage, allPages, lastPageParam) => {
			return lastPage.length === ApiLimits.Library ? lastPageParam + 1 : undefined
		},
		getPreviousPageParam: (firstPage, allPages, firstPageParam) => {
			return firstPageParam === 0 ? null : firstPageParam - 1
		},
		...startPageOptions(startPage, queryKey),
	})
}

export default useAlbums

export const useRecentlyAddedAlbums = () => {
	const api = getApi()
	const user = getUser()

	const [library] = useJellifyLibrary()

	return useInfiniteQuery(RecentlyAddedQuery(api, user, library))
}

export const useAlbumDiscs = (album: BaseItemDto, enabled: boolean = true) => {
	const api = getApi()

	return useQuery({ ...AlbumDiscsQuery(api, album), enabled })
}

export async function refreshAlbumDiscs(album: BaseItemDto) {
	return queryClient.query({
		...AlbumDiscsQuery(getApi(), album),
		staleTime: 0,
	})
}

export async function prefetchAlbumDiscsQuery(album: BaseItemDto) {
	return queryClient.query(AlbumDiscsQuery(getApi(), album)).catch(() => {})
}

const AlbumDiscsQuery = (api: Api | undefined, album: BaseItemDto) => ({
	queryKey: AlbumDiscsQueryKey(album),
	queryFn: () => fetchAlbumDiscs(api, album),
	gcTime: QueryAges.OneWeek,
})
