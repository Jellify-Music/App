import { useQuery } from '@tanstack/react-query'
import type { Api } from '@jellyfin/sdk'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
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

const POPULAR_LIMIT = 20

/**
 * The artist's most listened to songs on ListenBrainz that are in the library, most popular
 * first. The plugin answers with IDs, so the tracks themselves are fetched from Jellyfin.
 */
export async function fetchPopularTracks(
	api: Api,
	artistId: string,
	userId: string,
	signal?: AbortSignal,
): Promise<BaseItemDto[]> {
	const path = `Artists/${artistId}/PopularTracks?userId=${userId}&limit=${POPULAR_LIMIT}`
	const ranked = (await get<{ Tracks?: { Id: string }[] }>(api, path, signal)).Tracks ?? []
	if (ranked.length === 0) return []

	const ids = ranked.map(({ Id }) => Id)
	const response = await getLibraryApi(api).getItems(
		{ ids, userId, enableUserData: true },
		{ signal },
	)
	const tracks = new Map((response.data.Items ?? []).map((track) => [track.Id, track]))
	// Jellyfin doesn't keep the order of the IDs
	return ids.flatMap((id) => tracks.get(id) ?? [])
}

/**
 * The artist's popular tracks. Needs the Better Jellify plugin. It isn't gated on the plugin's
 * `PopularTracks` feature, as artists it has cached answer without a ListenBrainz token. Any
 * error (no token, ListenBrainz unreachable) just leaves the list empty.
 */
export const useArtistPopularTracks = (artistId: string, wanted = true) => {
	const api = getApi()
	const user = getUser()

	// Without the plugin, asking would flash the Popular section on every artist
	const installed = useIsBetterJellifyInstalled()

	return useQuery({
		queryKey: ['BETTER_JELLIFY_POPULAR_TRACKS', api?.basePath, user?.id, artistId],
		queryFn: ({ signal }) => fetchPopularTracks(api!, artistId, user!.id, signal),
		enabled: wanted && installed && !!api && !!user && !!artistId,
		staleTime: QueryAges.OneDay,
		retry: false,
	})
}

const useBetterJellifyFeatures = () => {
	const api = getApi()

	return useQuery({
		queryKey: ['BETTER_JELLIFY_FEATURES', api?.basePath],
		queryFn: ({ signal }) => fetchBetterJellifyFeatures(api!, signal),
		enabled: !!api,
		staleTime: QueryAges.OneDay,
	})
}

/** Asks the plugin itself, as only administrators can read Jellyfin's plugin list. */
export const useIsBetterJellifyInstalled = () => (useBetterJellifyFeatures().data?.length ?? 0) > 0

/** The playlists holding any of the artist's tracks. Needs the Better Jellify plugin. */
export const useArtistPlaylists = (artistId: string) => {
	const api = getApi()
	const user = getUser()

	const features = useBetterJellifyFeatures()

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
