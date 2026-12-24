import { useQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { ApiLimits } from '../../../configs/querying/index.config'
import { useJellifyLibrary } from '../../../stores/auth'
import { getApi, getUser } from '../../../stores/auth/utils'
import { MusicLibraryQueryKey } from '../libraries/keys'
import { useBetterJellify } from '../better-jellify'
import type { Api } from '@jellyfin/sdk'
import type { JellifyUser } from '../../../types/JellifyUser'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'

/** One letter of the Better Jellify server plugin's index: where its tracks start in the list sorted by Name. */
export type LetterIndexEntry = { Letter: string; StartIndex: number; Count: number }

type LetterIndexResponse = { TotalRecordCount: number; Letters: LetterIndexEntry[] }

/**
 * Identifies one library Tracks list: its library, order and filters. A letter jump applies only to
 * the list it was made on, so changing any of these starts the list from the top again.
 */
export function tracksListId(
	libraryId: string | undefined,
	sortBy: string | undefined,
	sortDescending: boolean,
	filters: object,
) {
	return JSON.stringify([libraryId ?? null, sortBy ?? null, sortDescending, filters])
}

/**
 * The first page that a library Tracks list loads. A letter jump sets it to the page that holds the
 * letter's first track, so the list starts there instead of paging through everything before it.
 */
export const useTracksStartPage = create<{
	listId: string | undefined
	startPage: number
	jump: (listId: string, startPage: number) => void
	reset: () => void
}>()((set) => ({
	listId: undefined,
	startPage: 0,
	jump: (listId, startPage) => set({ listId, startPage }),
	reset: () => set({ listId: undefined, startPage: 0 }),
}))

/** The page a list starts at: where a jump on this same list put it, otherwise the first. */
export const useStartPageOf = (listId: string | undefined) =>
	useTracksStartPage((state) =>
		listId !== undefined && state.listId === listId ? state.startPage : 0,
	)

/**
 * Fetches the A to Z index of the library's tracks, sorted by Name, from the Better Jellify server
 * plugin (GET /BetterJellify/LetterIndex).
 *
 * @returns The letters, or null for an answer it cannot use. A failed request throws, so it is not
 * kept as an answer; meanwhile the A to Z bar pages through the list as before.
 */
export async function fetchTracksLetterIndex(
	api: Api,
	user: JellifyUser,
	library: JellifyLibrary | undefined,
	isFavorite: boolean,
	signal?: AbortSignal,
): Promise<LetterIndexEntry[] | null> {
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
			entry.StartIndex >= 0 &&
			Number.isInteger(entry.Count) &&
			entry.Count > 0,
	)
}

/**
 * The A to Z index of the library's tracks from {@link fetchTracksLetterIndex}, kept for five minutes.
 * It is only asked for when the server's Better Jellify plugin has the letter index, so a server
 * without the plugin gets no requests for it.
 */
export function useTracksLetterIndex(enabled: boolean, isFavorite: boolean) {
	const [library] = useJellifyLibrary()
	const api = getApi()
	const user = getUser()
	const hasLetterIndex = useBetterJellify().hasFeature('LetterIndex')

	const query = useQuery({
		queryKey: [
			'TRACKS_LETTER_INDEX',
			api?.basePath,
			user?.id,
			MusicLibraryQueryKey(library?.musicLibraryId),
			`favorites:${isFavorite}`,
		],
		// Wait for the signed-in session, so a launch does not cache "no plugin" before it is restored.
		enabled: enabled && hasLetterIndex && Boolean(api && user),
		staleTime: 5 * 60 * 1000,
		retry: false,
		queryFn: ({ signal }) =>
			api && user ? fetchTracksLetterIndex(api, user, library, isFavorite, signal) : null,
	})

	// An index saved by an earlier launch counts only once this launch has seen the plugin offer it.
	return { data: hasLetterIndex ? query.data : undefined }
}

/**
 * The page of {@link ApiLimits.Library} tracks that holds the first track of a letter. A letter with
 * no tracks goes to the next letter that has some, like the paging fallback, and a letter after the
 * last one goes to the end of the list.
 */
export function pageOfLetter(index: LetterIndexEntry[], letter: string) {
	if (index.length === 0) return undefined
	const upper = letter.toUpperCase()
	const entry =
		index.find((e) => e.Letter === upper) ??
		index.find((e) => e.Letter !== '#' && e.Letter > upper)
	const start = entry
		? entry.StartIndex
		: Math.max(...index.map((e) => e.StartIndex + e.Count)) - 1
	return Math.floor(start / ApiLimits.Library)
}
