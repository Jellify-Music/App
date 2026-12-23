import { useQuery } from '@tanstack/react-query'
import type { Api } from '@jellyfin/sdk'
import { QueryAges } from '../../../constants/durations'
import { useJellyfinServer } from '../../../hooks/auth/server'
import { getApi } from '../../../stores/auth/utils'
import useJellifyStore from '../../../stores/auth'

/** A Better Jellify feature, named after its endpoint. */
export type BetterJellifyFeature = 'SongPlaylists' | 'ArtistPlaylists' | 'NewMusic' | 'LetterIndex'

/** What GET /BetterJellify/Info says about the Better Jellify server plugin. */
export type BetterJellifyInfo = { Version: string; Features: string[] }

export const BetterJellifyInfoQueryKey = (serverUrl: string | undefined) => [
	'BETTER_JELLIFY_INFO',
	serverUrl,
]

/**
 * Asks the server whether it has the Better Jellify plugin, and which features. Jellyfin's own plugin
 * list is for administrators only, so the plugin answers this for any signed-in user.
 *
 * @returns The plugin's info, or null when the server does not have the plugin (it answers 404),
 * has a version without this endpoint, or gives an unusable answer.
 * @throws Any other failure, such as a timeout, so that it is not kept as "no plugin".
 */
export async function fetchBetterJellifyInfo(
	api: Api,
	signal?: AbortSignal,
): Promise<BetterJellifyInfo | null> {
	try {
		const { data } = await api.axiosInstance.get<Partial<BetterJellifyInfo>>(
			`${api.basePath}/BetterJellify/Info`,
			{ headers: { Authorization: api.authorizationHeader }, signal },
		)
		if (typeof data?.Version !== 'string' || !Array.isArray(data.Features)) return null
		return {
			Version: data.Version,
			Features: data.Features.filter((feature) => typeof feature === 'string'),
		}
	} catch (error) {
		if ((error as { response?: { status?: number } })?.response?.status === 404) return null
		throw error
	}
}

/**
 * Whether the server has the Better Jellify plugin and which of its features. The answer is asked
 * for once per server and kept for a day, across app launches, so a server without the plugin gets
 * one request a day instead of one for each feature that could use it.
 */
export function useBetterJellify() {
	const [server] = useJellyfinServer()
	const signedIn = useJellifyStore((state) => Boolean(state.user?.accessToken))

	const { data } = useQuery({
		queryKey: BetterJellifyInfoQueryKey(server?.url),
		enabled: Boolean(server?.url) && signedIn,
		staleTime: QueryAges.OneDay,
		retry: false,
		queryFn: ({ signal }) => {
			const api = getApi()
			// Fail instead of answering null, which would be kept for a day as "no plugin".
			if (!api) throw new Error('Not signed in')
			return fetchBetterJellifyInfo(api, signal)
		},
	})

	return {
		/** Undefined until the server has answered. */
		isInstalled: data === undefined ? undefined : data !== null,
		version: data?.Version,
		hasFeature: (feature: BetterJellifyFeature) => data?.Features.includes(feature) ?? false,
	}
}
