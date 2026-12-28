import { useInfiniteQuery, type UseInfiniteQueryResult } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { fetchGenres, sortGenres } from './utils'
import { GenresQueryKey, GenreTracksQueryKey } from './keys'
import fetchTracks from '../track/utils'
import { ItemSortBy, SortOrder } from '@jellyfin/sdk/lib/generated-client'
import { getApi, getUser } from '../../../stores/auth/utils'
import { useJellifyLibrary } from '../../../stores/auth'
import { ApiLimits } from '../../../configs/querying/index.config'
import { uniqBy } from 'lodash'

export const useGenres = (): UseInfiniteQueryResult<BaseItemDto[], Error> => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	return useInfiniteQuery({
		queryKey: GenresQueryKey(library?.musicLibraryId, user?.id),
		queryFn: ({ pageParam, signal }) => fetchGenres(api, user, library, pageParam, signal),
		initialPageParam: 0,
		getNextPageParam: (lastPage, allPages, lastPageParam) => {
			// Pages merged from several music libraries can hold more than one page's worth
			return lastPage.length >= ApiLimits.Library ? lastPageParam + 1 : undefined
		},
		select: (data) => sortGenres(uniqBy(data.pages.flat(), ({ Id }) => Id)),
	})
}

/**
 * The tracks in a genre, sorted by name, for the Genre screen.
 *
 * @param genre The genre to list the tracks of
 */
export const useGenreTracks = (
	genre: BaseItemDto,
): UseInfiniteQueryResult<BaseItemDto[], Error> => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	return useInfiniteQuery({
		queryKey: GenreTracksQueryKey(genre.Id ?? undefined, library?.musicLibraryId, user?.id),
		queryFn: ({ pageParam, signal }) =>
			fetchTracks(
				api,
				user,
				library,
				pageParam,
				undefined,
				undefined,
				ItemSortBy.SortName,
				SortOrder.Ascending,
				undefined,
				genre.Id ? [genre.Id] : undefined,
				undefined,
				undefined,
				signal,
			),
		initialPageParam: 0,
		getNextPageParam: (lastPage, allPages, lastPageParam) =>
			lastPage.length === ApiLimits.Library ? lastPageParam + 1 : undefined,
		select: (data) => data.pages.flat(),
		enabled: Boolean(genre.Id),
	})
}
