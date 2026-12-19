import { useInfiniteQuery, type UseInfiniteQueryResult } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { fetchGenres, sortGenres } from './utils'
import { GenresQueryKey } from './keys'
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
