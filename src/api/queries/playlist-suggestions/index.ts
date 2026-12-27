import { useQuery } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { QueryKeys } from '../../../enums/query-keys'
import { fetchPlaylistSuggestions } from './utils'

export const PlaylistSuggestionsQueryKey = (playlist: BaseItemDto) => [
	QueryKeys.PlaylistSuggestions,
	playlist.Id!,
]

/**
 * Fetches AudioMuse AI's suggestions for a playlist
 *
 * The suggestions only change when refetched, so that they don't move around
 * under the user's finger
 *
 * @param playlist The playlist to get suggestions for
 */
export const usePlaylistSuggestions = (playlist: BaseItemDto) =>
	useQuery({
		queryKey: PlaylistSuggestionsQueryKey(playlist),
		queryFn: ({ signal }) => fetchPlaylistSuggestions(playlist.Id!, signal),
		staleTime: Infinity,
		enabled: Boolean(playlist.Id),
	})
