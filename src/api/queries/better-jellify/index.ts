import { useQuery } from '@tanstack/react-query'
import type { Api } from '@jellyfin/sdk'
import { QueryAges } from '../../../constants/durations'
import { getApi, getUser } from '../../../stores/auth/utils'

export interface ArtistPlaylist {
	Id: string
	Name: string
	MatchCount: number
}

async function get<T>(api: Api, path: string, signal?: AbortSignal): Promise<T> {
	const { data } = await api.axiosInstance.get<T>(`${api.basePath}/BetterJellify/${path}`, {
		headers: { Authorization: api.authorizationHeader },
		signal,
	})
	return data
}

/** The features the server's Better Jellify plugin offers, or none when it isn't installed. */
export async function fetchBetterJellifyFeatures(api: Api, signal?: AbortSignal) {
	try {
		return (await get<{ Features?: string[] }>(api, 'Info', signal)).Features ?? []
	} catch (error) {
		if ((error as { response?: { status?: number } }).response?.status === 404) return []
		throw error
	}
}

export async function fetchArtistPlaylists(
	api: Api,
	artistId: string,
	userId: string,
	signal?: AbortSignal,
) {
	const path = `Artists/${artistId}/Playlists?userId=${userId}`
	return (await get<{ Playlists?: ArtistPlaylist[] }>(api, path, signal)).Playlists ?? []
}

/** The playlists holding any of the artist's tracks. Needs the Better Jellify plugin. */
export const useArtistPlaylists = (artistId: string) => {
	const api = getApi()
	const user = getUser()

	const features = useQuery({
		queryKey: ['BETTER_JELLIFY_FEATURES', api?.basePath],
		queryFn: ({ signal }) => fetchBetterJellifyFeatures(api!, signal),
		enabled: !!api,
		staleTime: QueryAges.OneDay,
	})

	const supported = features.data?.includes('ArtistPlaylists') ?? false

	const playlists = useQuery({
		queryKey: ['BETTER_JELLIFY_ARTIST_PLAYLISTS', api?.basePath, user?.id, artistId],
		queryFn: ({ signal }) => fetchArtistPlaylists(api!, artistId, user!.id, signal),
		enabled: supported && !!user,
	})

	return {
		playlists: playlists.data,
		unsupported: features.isSuccess && !supported,
		isPending: features.isPending || (supported && playlists.isPending),
		isError: features.isError || playlists.isError,
		refetch: () => {
			features.refetch()
			if (supported) playlists.refetch()
		},
	}
}
