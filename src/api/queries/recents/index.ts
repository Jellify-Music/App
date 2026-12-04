import { RecentlyPlayedArtistsQueryKey, RecentlyPlayedTracksQueryKey } from './keys'
import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query'
import type { BaseItemDtoInfiniteQueryOptions } from '../../types/infinite-query'
import { fetchRecentlyPlayed, fetchRecentlyPlayedArtists } from './utils'
import { ApiLimits, MaxPages } from '../../../configs/querying/index.config'
import { isUndefined } from 'lodash'
import { useJellifyLibrary } from '../../../stores/auth'
import { getApi, getUser } from '../../../stores/auth/utils'
import { QueryAges } from '../../../constants/durations'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'

const RECENTS_QUERY_CONFIG: Pick<BaseItemDtoInfiniteQueryOptions, 'staleTime' | 'maxPages'> = {
	staleTime: QueryAges.OneHour,
	maxPages: MaxPages.Home,
}

export const useRecentlyPlayedTracks = () => {
	const [library] = useJellifyLibrary()

	return useInfiniteQuery(PlayItAgainQuery(library))
}

export const PlayItAgainQuery: (
	library: JellifyLibrary | undefined,
) => BaseItemDtoInfiniteQueryOptions = (library: JellifyLibrary | undefined) => {
	const api = getApi()

	const user = getUser()

	return {
		queryKey: RecentlyPlayedTracksQueryKey(user, library),
		queryFn: ({ pageParam, signal }) =>
			fetchRecentlyPlayed(api, user, library, pageParam, signal),
		initialPageParam: 0,
		select: (data: InfiniteData<BaseItemDto[]>) => data.pages.flatMap((page) => page),
		getNextPageParam: (
			lastPage: BaseItemDto[],
			allPages: BaseItemDto[][],
			lastPageParam: number,
			allPageParams: number[],
		) => {
			return lastPage.length === ApiLimits.Recents ? lastPageParam + 1 : undefined
		},
		getPreviousPageParam: (
			firstPage: BaseItemDto[],
			allPages: BaseItemDto[][],
			firstPageParam: number,
			allPageParams: number[],
		) => {
			return firstPageParam && firstPageParam > 0 ? firstPageParam - 1 : undefined
		},
		...RECENTS_QUERY_CONFIG,
	}
}

export const useRecentArtists = () => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	const {
		data: recentlyPlayedTracks,
		isPending: recentlyPlayedTracksPending,
		isStale: recentlyPlayedTracksStale,
	} = useRecentlyPlayedTracks()

	return useInfiniteQuery({
		queryKey: RecentlyPlayedArtistsQueryKey(user, library),
		queryFn: ({ pageParam, signal }) =>
			fetchRecentlyPlayedArtists(api, user, library, pageParam, signal),
		select: (data) => data.pages.flatMap((page) => page),
		initialPageParam: 0,
		getNextPageParam: (lastPage, allPages, lastPageParam, allPageParams) => {
			return lastPage.length > 0 ? lastPageParam + 1 : undefined
		},
		enabled:
			!isUndefined(recentlyPlayedTracks) &&
			!recentlyPlayedTracksPending &&
			!recentlyPlayedTracksStale,
		...RECENTS_QUERY_CONFIG,
	})
}
