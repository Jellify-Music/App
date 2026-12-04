import type { JellifyUser } from '../../../types/JellifyUser'
import { SuggestionQueryKeys } from './keys'
import { fetchAlbumSuggestions, fetchArtistSuggestions } from './utils/suggestions'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'
import type { UndefinedInitialDataInfiniteOptions } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import { queryClient } from '../../client'
import { MusicLibraryQueryKey } from '../libraries/keys'

export const DiscoverArtistsQuery = (
	user: JellifyUser | undefined,
	library: JellifyLibrary | undefined,
) => {
	return {
		queryKey: [
			SuggestionQueryKeys.InfiniteArtistSuggestions,
			user?.id,
			MusicLibraryQueryKey(library?.musicLibraryId),
		],
		queryFn: ({ pageParam, signal }) =>
			fetchArtistSuggestions(user, library?.musicLibraryId, pageParam, signal),
		getNextPageParam: (lastPage, allPages, lastPageParam, allPageParams) =>
			lastPage.length > 0 ? lastPageParam + 1 : undefined,
		select: (data) => data.pages.flatMap((page) => page),
		initialPageParam: 0,
		maxPages: 2,
	} as UndefinedInitialDataInfiniteOptions<
		BaseItemDto[],
		Error,
		BaseItemDto[],
		(string | undefined)[],
		number
	>
}

export async function ensureDiscoverArtistsQueryData(
	user: JellifyUser | undefined,
	library: JellifyLibrary | undefined,
) {
	return await queryClient.infiniteQuery({
		...DiscoverArtistsQuery(user, library),
		staleTime: 'static',
	})
}

export const DiscoverAlbumsQuery = (
	user: JellifyUser | undefined,
	library: JellifyLibrary | undefined,
) => {
	return {
		queryKey: [
			SuggestionQueryKeys.InfiniteAlbumSuggestions,
			user?.id,
			MusicLibraryQueryKey(library?.musicLibraryId),
		],
		queryFn: ({ pageParam, signal }) =>
			fetchAlbumSuggestions(user, library?.musicLibraryId, pageParam, signal),
		getNextPageParam: (lastPage, allPages, lastPageParam, allPageParams) =>
			lastPage.length > 0 ? lastPageParam + 1 : undefined,
		select: (data) => data.pages.flatMap((page) => page),
		initialPageParam: 0,
		maxPages: 2,
	} as UndefinedInitialDataInfiniteOptions<
		BaseItemDto[],
		Error,
		BaseItemDto[],
		(string | undefined)[],
		number
	>
}

export async function ensureDiscoverAlbumsQueryData(
	user: JellifyUser | undefined,
	library: JellifyLibrary | undefined,
) {
	return await queryClient.infiniteQuery({
		...DiscoverAlbumsQuery(user, library),
		staleTime: 'static',
	})
}
