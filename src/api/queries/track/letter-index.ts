import { useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { ApiLimits } from '../../../configs/querying/index.config'
import { useJellifyLibrary } from '../../../stores/auth'
import { getApi, getUser } from '../../../stores/auth/utils'
import { MusicLibraryQueryKey } from '../libraries/keys'
import type { Api } from '@jellyfin/sdk'
import type { JellifyUser } from '../../../types/JellifyUser'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'

/** One letter of the Better Jellify server plugin's index: where its tracks start in the list sorted by Name. */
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
 * Fetches the A to Z index of the library's tracks, sorted by Name, from the Better Jellify server
 * plugin (GET /BetterJellify/LetterIndex).
 *
 * @returns The letters, or null when the server does not have the plugin or its answer is unusable,
 * in which case the A to Z bar pages through the list as before.
 */
export async function fetchTracksLetterIndex(
	api: Api,
	user: JellifyUser,
	library: JellifyLibrary | undefined,
	isFavorite: boolean,
	signal?: AbortSignal,
): Promise<LetterIndexEntry[] | null> {
	try {
		const { data } = await api.axiosInstance.get<Partial<LetterIndexResponse>>(
			`${api.basePath}/BetterJellify/LetterIndex`,
			{
				headers: { Authorization: api.authorizationHeader },
				params: {
					userId: user.id,
					// Without a chosen library the index covers every music library, like the list.
					...(library?.musicLibraryId ? { parentId: library.musicLibraryId } : {}),
					includeItemTypes: 'Audio',
					sortBy: 'Name',
					...(isFavorite ? { isFavorite: true } : {}),
				},
				signal,
			},
		)
		const letters = data?.Letters
		if (!Array.isArray(letters)) return null
		// A plain array, because the query cache is persisted as JSON and a Map would not survive it.
		return letters.filter(
			(entry) =>
				typeof entry?.Letter === 'string' &&
				Number.isInteger(entry.StartIndex) &&
				entry.StartIndex >= 0,
		)
	} catch {
		// A server without the plugin answers 404.
		return null
	}
}

/**
 * The A to Z index of the library's tracks from {@link fetchTracksLetterIndex}, kept for five minutes.
 * Its data is null when the server does not have the plugin.
 */
export function useTracksLetterIndex(enabled: boolean, isFavorite: boolean) {
	const [library] = useJellifyLibrary()
	const api = getApi()
	const user = getUser()

	return useQuery({
		queryKey: [
			'TRACKS_LETTER_INDEX',
			api?.basePath,
			user?.id,
			MusicLibraryQueryKey(library?.musicLibraryId),
			`favorites:${isFavorite}`,
		],
		// Wait for the signed-in session, so a launch does not cache "no plugin" before it is restored.
		enabled: enabled && Boolean(api && user),
		staleTime: 5 * 60 * 1000,
		retry: false,
		queryFn: ({ signal }) =>
			api && user ? fetchTracksLetterIndex(api, user, library, isFavorite, signal) : null,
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
