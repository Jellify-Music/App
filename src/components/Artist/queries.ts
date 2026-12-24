import {
	BaseItemKind,
	ItemFields,
	ItemFilter,
	ItemSortBy,
	SortOrder,
	type BaseItemDto,
} from '@jellyfin/sdk/lib/generated-client/models'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import { useQuery } from '@tanstack/react-query'
import { getApi, getUser } from '../../stores/auth/utils'
import { useJellifyLibrary } from '../../stores/auth'
import { fetchInstantMixFromItem } from '../../api/queries/instant-mix/utils'
import { TracksQueryKey } from '../../api/queries/track/keys'

/** The artist with its biography and provider IDs, which list responses leave out. */
export const useArtistDetails = (artist: BaseItemDto) => {
	const api = getApi()
	const user = getUser()

	const { data } = useQuery({
		queryKey: ['ARTIST_DETAILS', artist.Id],
		queryFn: async ({ signal }) => {
			const response = await getLibraryApi(api!).getItems(
				{
					ids: [artist.Id!],
					userId: user?.id,
					fields: [ItemFields.Overview, ItemFields.ProviderIds, ItemFields.Genres],
					enableUserData: true,
				},
				{ signal },
			)
			return response.data.Items?.[0] ?? artist
		},
		enabled: !!api && !!artist.Id,
	})

	return data ?? artist
}

/**
 * Every track by the artist, for downloading them all. It can run to thousands of tracks, so it's
 * fetched only when needed and dropped on leaving the page rather than persisted.
 */
export const useEveryArtistTrack = (artistId: string, enabled: boolean) => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	return useQuery({
		queryKey: ['ARTIST_EVERY_TRACK', artistId, library?.musicLibraryId],
		queryFn: async ({ signal }) => {
			const response = await getLibraryApi(api!).getItems(
				{
					artistIds: [artistId],
					includeItemTypes: [BaseItemKind.Audio],
					parentId: library?.musicLibraryId,
					userId: user?.id,
					recursive: true,
					sortBy: [ItemSortBy.Album, ItemSortBy.SortName],
				},
				{ signal },
			)
			return response.data.Items ?? []
		},
		enabled: enabled && !!api && !!artistId,
		gcTime: 0,
	})
}

/** All of the user's favorite tracks by the artist, most played first. */
export const useArtistFavoriteTracks = (artistId: string) => {
	const api = getApi()
	const user = getUser()
	const [library] = useJellifyLibrary()

	return useQuery({
		// Starts like the other favorite track keys, so changing a favorite refetches it
		queryKey: [
			...TracksQueryKey(true, false, false, true, library, undefined, artistId, 'PlayCount'),
			'every',
		],
		queryFn: async ({ signal }) => {
			const response = await getLibraryApi(api!).getItems(
				{
					artistIds: [artistId],
					includeItemTypes: [BaseItemKind.Audio],
					filters: [ItemFilter.IsFavorite],
					parentId: library?.musicLibraryId,
					userId: user?.id,
					recursive: true,
					sortBy: [ItemSortBy.PlayCount, ItemSortBy.Name],
					sortOrder: [SortOrder.Descending, SortOrder.Ascending],
					enableUserData: true,
				},
				{ signal },
			)
			return response.data.Items ?? []
		},
		// Play counts move on while the app is open
		refetchOnMount: 'always',
		enabled: !!api && !!artistId,
	})
}

export const useArtistMix = (artist: BaseItemDto, enabled: boolean) => {
	const api = getApi()
	const user = getUser()

	return useQuery({
		queryKey: ['ARTIST_MIX', artist.Id],
		queryFn: ({ signal }) => fetchInstantMixFromItem(api, user, artist, signal),
		enabled,
	})
}
