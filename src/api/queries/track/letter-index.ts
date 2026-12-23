import { useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { ApiLimits } from '../../../configs/querying/index.config'
import { useJellifyLibrary } from '../../../stores/auth'
import { getApi, getUser } from '../../../stores/auth/utils'
import { MusicLibraryQueryKey } from '../libraries/keys'

/** One letter of the Jellify server plugin's index: where its tracks start in the list sorted by Name. */
export type LetterIndexEntry = { Letter: string; StartIndex: number; Count: number }

type LetterIndexResponse = { TotalRecordCount: number; Letters: LetterIndexEntry[] }

/**
 * The first page that the library Tracks list loads. A letter jump sets it to the page that holds
 * that letter's first track, so the list starts there instead of paging through everything before it.
 */
export const useTracksStartPage = create<{
	startPage: number
	setStartPage: (page: number) => void
}>()((set) => ({
	startPage: 0,
	setStartPage: (startPage) => set({ startPage }),
}))

/**
 * The A to Z index of the library's tracks, sorted by Name, from the Jellify server plugin
 * (GET /Jellify/LetterIndex). Resolves to undefined when the server does not have the plugin.
 */
export function useTracksLetterIndex(enabled: boolean) {
	const [library] = useJellifyLibrary()
	const api = getApi()
	const user = getUser()

	return useQuery({
		queryKey: [
			'TRACKS_LETTER_INDEX',
			api?.basePath,
			user?.id,
			MusicLibraryQueryKey(library?.musicLibraryId),
		],
		// Wait for the signed-in session, so a launch does not cache "no plugin" before it is restored.
		enabled: enabled && Boolean(api && user),
		staleTime: 5 * 60 * 1000,
		retry: false,
		queryFn: async ({ signal }) => {
			if (!api || !user) return null
			try {
				const { data } = await api.axiosInstance.get<LetterIndexResponse>(
					`${api.basePath}/Jellify/LetterIndex`,
					{
						headers: { Authorization: api.authorizationHeader },
						params: {
							userId: user.id,
							// Without a chosen library the index covers every music library, like the list.
							...(library?.musicLibraryId
								? { parentId: library.musicLibraryId }
								: {}),
							includeItemTypes: 'Audio',
							sortBy: 'Name',
						},
						signal,
					},
				)
				// A plain array, because the query cache is persisted as JSON and a Map would not survive it.
				return data.Letters
			} catch {
				// No plugin on this server: the A to Z bar pages through the list instead.
				return null
			}
		},
	})
}

/** The page of {@link ApiLimits.Library} tracks that holds the first track of a letter. */
export function pageOfLetter(index: LetterIndexEntry[], letter: string) {
	const upper = letter.toUpperCase()
	const entry =
		index.find((e) => e.Letter === upper) ??
		// A letter with no tracks jumps to the next letter that has some, like the paging fallback.
		index.find((e) => e.Letter !== '#' && e.Letter > upper)
	return entry ? Math.floor(entry.StartIndex / ApiLimits.Library) : undefined
}
