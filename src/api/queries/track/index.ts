import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query'
import { TracksQueryKey } from './keys'
import fetchTracks from './utils'
import { type BaseItemDto, ItemSortBy, SortOrder } from '@jellyfin/sdk/lib/generated-client'
import flattenInfiniteQueryPages from '../../../utils/query-selectors'
import { ApiLimits } from '../../../configs/querying/index.config'
import { getIsFavoriteFromCache } from '../user-data/cache'
import { useJellifyLibrary } from '../../../stores/auth'
import { getApi, getUser } from '../../../stores/auth/utils'
import useLibraryStore from '../../../stores/library'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { useDownloadedTracks } from 'nitro-ui-player'
import { useStartPageOf } from './letter-index'
import { QueryAges } from '../../../constants/durations'

const useTracks = (
	sortBy: ItemSortBy,
	sortOrder: SortOrder,
	isFavoritesParam: boolean | undefined,
	isUnplayedParam: boolean | undefined,
	listId?: string,
) => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()
	const trackFilters = useLibraryStore((state) => state.filters.tracks)
	const librarySortBy = useLibraryStore((state) => state.sortBy.tracks) ?? undefined
	const isLibrarySortDescending = useLibraryStore((state) => state.sortDescending.tracks) ?? false
	const isLibraryFavorites = trackFilters.isFavorites
	const isDownloaded = trackFilters.isDownloaded ?? false
	const isLibraryUnplayed = trackFilters.isUnplayed ?? false
	const libraryGenreIds = trackFilters.genreIds
	const libraryYearMin = trackFilters.yearMin
	const libraryYearMax = trackFilters.yearMax

	// Use provided values or fallback to library context
	// If artistId is present, we use isFavoritesParam if provided, otherwise false (default to showing all artist tracks)
	// If artistId is NOT present, we use isFavoritesParam if provided, otherwise fallback to library context
	const isFavorites = isFavoritesParam !== undefined ? isFavoritesParam : isLibraryFavorites
	const isUnplayed = isUnplayedParam !== undefined ? isUnplayedParam : isLibraryUnplayed
	const finalSortBy = librarySortBy ?? sortBy ?? ItemSortBy.Name
	const finalSortOrder =
		sortOrder ?? (isLibrarySortDescending ? SortOrder.Descending : SortOrder.Ascending)

	const { downloadedTracks } = useDownloadedTracks()

	// A letter jump starts this list at a later page; earlier pages load when scrolling up.
	const jumpedPage = useStartPageOf(listId)
	const startPage = isDownloaded ? 0 : jumpedPage

	const selectTracks = (data: InfiniteData<BaseItemDto[], unknown>) => {
		if (finalSortBy === ItemSortBy.SortName || finalSortBy === ItemSortBy.Name) {
			return flattenInfiniteQueryPages(data)
		}
		return data.pages.flatMap((page) => page)
	}

	const queryKey = TracksQueryKey(
		isFavorites === true,
		isDownloaded,
		isUnplayed === true,
		finalSortOrder === SortOrder.Descending,
		library,
		downloadedTracks?.length,
		undefined,
		finalSortBy,
		finalSortOrder,
		isDownloaded ? undefined : libraryGenreIds,
		libraryYearMin,
		libraryYearMax,
		startPage,
	)

	return useInfiniteQuery({
		queryKey,
		queryFn: ({ pageParam, signal }) => {
			if (!isDownloaded) {
				return fetchTracks(
					api,
					user,
					library,
					pageParam,
					isFavorites,
					isUnplayed,
					finalSortBy,
					finalSortOrder,
					undefined,
					libraryGenreIds,
					libraryYearMin,
					libraryYearMax,
					signal,
				)
			} else {
				let items = (downloadedTracks ?? []).map((download) =>
					getTrackDto(download.originalTrack),
				)

				console.debug('Downloaded tracks before filtering and sorting:', items)

				if (libraryYearMin != null || libraryYearMax != null) {
					const min = libraryYearMin ?? 0
					const max = libraryYearMax ?? new Date().getFullYear()
					items = items
						.filter((track) => track !== undefined)
						.filter((track) => {
							const y =
								'ProductionYear' in track
									? (track as BaseItemDto).ProductionYear
									: undefined
							if (y == null) return false
							return y >= min && y <= max
						})
				}
				const sortByForCompare =
					finalSortBy === ItemSortBy.SortName ? ItemSortBy.Name : finalSortBy
				items = items
					.filter((track) => track !== undefined)
					.sort((a, b) => compareDownloadedTracks(a, b, sortByForCompare, finalSortOrder))
				return items
					.filter((track) => track !== undefined)
					.filter((track) => {
						if (!isFavorites) return true
						else return getIsFavoriteFromCache(track)
					})
			}
		},
		initialPageParam: startPage,
		getNextPageParam: (lastPage, allPages, lastPageParam, allPageParams) => {
			if (isDownloaded) return undefined
			else return lastPage.length === ApiLimits.Library ? lastPageParam + 1 : undefined
		},
		getPreviousPageParam: (firstPage, allPages, firstPageParam) =>
			firstPageParam > 0 ? firstPageParam - 1 : undefined,
		// Keep showing the list while a jump loads its page, but not while a new sort or filter loads.
		placeholderData: (previous, previousQuery) =>
			previousQuery && sameListOtherStart(previousQuery.queryKey, queryKey)
				? previous
				: undefined,
		// Each jump is its own query: let it go soon after the list moves on, and never save it to disk.
		...(startPage > 0 ? { gcTime: QueryAges.OneHour / 4, meta: { persist: false } } : {}),
		select: selectTracks,
	})
}

export const useArtistTracks = (
	artistId: string,
	sortBy?: ItemSortBy,
	sortOrder?: SortOrder,
	isFavoritesParam?: boolean | undefined,
	isUnplayedParam?: boolean | undefined,
) => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	const selectTracks = (data: InfiniteData<BaseItemDto[], unknown>) => {
		return flattenInfiniteQueryPages(data, {
			sortBy:
				sortBy === ItemSortBy.Artist
					? ItemSortBy.Artist
					: sortBy === ItemSortBy.Album
						? ItemSortBy.Album
						: ItemSortBy.SortName,
		})
	}

	const artistTracksInfiniteQuery = useInfiniteQuery({
		queryKey: TracksQueryKey(
			isFavoritesParam === true,
			false,
			isUnplayedParam === true,
			sortOrder === SortOrder.Descending,
			library,
			undefined,
			artistId,
			sortBy,
			sortOrder,
		),
		queryFn: ({ pageParam }) => {
			return fetchTracks(
				api,
				user,
				library,
				pageParam,
				isFavoritesParam,
				isUnplayedParam,
				sortBy,
				sortOrder,
				artistId,
			)
		},
		initialPageParam: 0,
		getNextPageParam: (lastPage, allPages, lastPageParam, allPageParams) => {
			if (!lastPage) return undefined
			return lastPage.length === ApiLimits.Library ? lastPageParam + 1 : undefined
		},
		select: selectTracks,
	})
	return artistTracksInfiniteQuery
}
export default useTracks

/** Whether two Tracks query keys are for the same list, starting at different pages. */
function sameListOtherStart(a: readonly unknown[], b: readonly unknown[]) {
	const withoutStart = (key: readonly unknown[]) =>
		JSON.stringify(
			key.filter((part) => !(typeof part === 'string' && part.startsWith('start:'))),
		)
	return withoutStart(a) === withoutStart(b)
}

function getSortValue(item: BaseItemDto, sortBy: ItemSortBy): string | number {
	switch (sortBy) {
		case ItemSortBy.Name:
		case ItemSortBy.SortName:
			return item.Name ?? item.SortName ?? ''
		case ItemSortBy.Album:
			return item.Album ?? ''
		case ItemSortBy.Artist:
			return item.AlbumArtist ?? item.Artists?.[0] ?? ''
		case ItemSortBy.DateCreated:
			return item.DateCreated ? new Date(item.DateCreated).getTime() : 0
		case ItemSortBy.PlayCount:
			return item.UserData?.PlayCount ?? 0
		case ItemSortBy.PremiereDate:
			return item.PremiereDate ? new Date(item.PremiereDate).getTime() : 0
		case ItemSortBy.Runtime:
			return item.RunTimeTicks ?? 0
		default:
			return item.Name ?? item.SortName ?? ''
	}
}

function compareDownloadedTracks(
	a: BaseItemDto,
	b: BaseItemDto,
	sortBy: ItemSortBy,
	sortOrder: SortOrder,
): number {
	const aVal = getSortValue(a, sortBy)
	const bVal = getSortValue(b, sortBy)
	const isDesc = sortOrder === SortOrder.Descending
	let cmp: number
	if (typeof aVal === 'number' && typeof bVal === 'number') {
		cmp = aVal - bVal
	} else {
		const aStr = String(aVal)
		const bStr = String(bVal)
		cmp = aStr.localeCompare(bStr, undefined, { sensitivity: 'base' })
	}
	return isDesc ? -cmp : cmp
}
