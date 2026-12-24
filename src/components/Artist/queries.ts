import {
	BaseItemKind,
	ItemFields,
	ItemSortBy,
	type BaseItemDto,
} from '@jellyfin/sdk/lib/generated-client/models'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import { useQuery } from '@tanstack/react-query'
import { getApi, getUser } from '../../stores/auth/utils'
import { useJellifyLibrary } from '../../stores/auth'
import { fetchInstantMixFromItem } from '../../api/queries/instant-mix/utils'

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

/** Every track by the artist, for downloading them all. */
export const useEveryArtistTrack = (artistId: string) => {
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
