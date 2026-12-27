import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { create } from 'zustand'
import { ApiLimits } from '../../../configs/querying/index.config'
import { useJellifyLibrary } from '../../../stores/auth'
import { getApi, getUser } from '../../../stores/auth/utils'
import { MusicLibraryQueryKey } from '../libraries/keys'
import { useBetterJellify } from '.'
import type { Api } from '@jellyfin/sdk'
import type { JellifyUser } from '../../../types/JellifyUser'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'

/** A Library list with an A to Z bar that the Better Jellify letter index can jump. */
export type LibraryList = 'tracks' | 'albums' | 'artists'

/** The order a letter index is for: the list's own sort. */
export type LetterIndexSort = 'Name' | 'SortName'

/** One letter of the Better Jellify server plugin's index: where its items start in the sorted list. */
export type LetterIndexEntry = { Letter: string; StartIndex: number; Count: number }

type LetterIndexResponse = { TotalRecordCount: number; Letters: LetterIndexEntry[] }

/** The item type the plugin indexes for each list. Artists is the album artists list. */
const itemTypes: Record<LibraryList, string> = {
	tracks: 'Audio',
	albums: 'MusicAlbum',
	artists: 'MusicArtist',
}

/**
 * Identifies one Library list: which list, and its library, order and filters. A letter jump applies
 * only to the list it was made on, so changing any of these starts the list from the top again.
 */
export function libraryListId(
	list: LibraryList,
	libraryId: string | undefined,
	sortBy: string | undefined,
	sortDescending: boolean,
	filters: object,
) {
	return JSON.stringify([list, libraryId ?? null, sortBy ?? null, sortDescending, filters])
}

type Jump = { listId: string; startPage: number }

/**
 * The first page that each Library list loads. A letter jump sets it to the page that holds the
 * letter's first item, so the list starts there instead of paging through everything before it.
 * Each list keeps its own jump, so switching tabs does not undo one.
 */
export const useLibraryStartPage = create<{
	jumps: Partial<Record<LibraryList, Jump>>
	jump: (list: LibraryList, listId: string, startPage: number) => void
	reset: (list: LibraryList) => void
}>()((set) => ({
	jumps: {},
	jump: (list, listId, startPage) =>
		set((state) => ({ jumps: { ...state.jumps, [list]: { listId, startPage } } })),
	reset: (list) =>
		set((state) => {
			const jumps = { ...state.jumps }
			delete jumps[list]
			return { jumps }
		}),
}))

/** The page a list starts at: where a jump on this same list put it, otherwise the first. */
export const useStartPageOf = (list: LibraryList, listId: string | undefined) =>
	useLibraryStartPage((state) => {
		const jump = state.jumps[list]
		return listId !== undefined && jump?.listId === listId ? jump.startPage : 0
	})

/**
 * Fetches the A to Z index of a Library list from the Better Jellify server plugin
 * (GET /BetterJellify/LetterIndex).
 *
 * @returns The letters, or null for an answer it cannot use. A failed request throws, so it is not
 * kept as an answer; meanwhile the A to Z bar pages through the list as before.
 */
export async function fetchLetterIndex(
	api: Api,
	user: JellifyUser,
	library: JellifyLibrary | undefined,
	list: LibraryList,
	sortBy: LetterIndexSort,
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
				includeItemTypes: itemTypes[list],
				sortBy,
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
 * The A to Z index of a Library list from {@link fetchLetterIndex}, kept for five minutes. It is only
 * asked for when the server's Better Jellify plugin has the letter index, so a server without the
 * plugin gets no requests for it.
 */
export function useLetterIndex(
	list: LibraryList,
	enabled: boolean,
	sortBy: LetterIndexSort,
	isFavorite: boolean,
) {
	const [library] = useJellifyLibrary()
	const api = getApi()
	const user = getUser()
	const hasLetterIndex = useBetterJellify().hasFeature('LetterIndex')

	const query = useQuery({
		queryKey: [
			'LETTER_INDEX',
			list,
			sortBy,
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
			api && user
				? fetchLetterIndex(api, user, library, list, sortBy, isFavorite, signal)
				: null,
	})

	// An index saved by an earlier launch counts only once this launch has seen the plugin offer it.
	return { data: hasLetterIndex ? query.data : undefined }
}

/**
 * The letter jump of one Library list: asks for its index when the list can jump, and returns the
 * function the A to Z bar calls. That function answers false when the list cannot jump to the letter
 * this way, so the bar pages through the list as before.
 *
 * @param canJump Whether the server's index matches the list: in ascending order by Name or SortName,
 * with no filter but favourites.
 * @param failed Whether the list failed to load. After a jump, that goes back to the top of the list.
 */
export function useLetterJump(
	list: LibraryList,
	listId: string,
	canJump: boolean,
	sortBy: LetterIndexSort,
	isFavorite: boolean,
	failed: boolean,
) {
	const { data: letterIndex } = useLetterIndex(list, canJump, sortBy, isFavorite)
	const jump = useLibraryStartPage((state) => state.jump)
	const reset = useLibraryStartPage((state) => state.reset)
	const jumpedPage = useStartPageOf(list, listId)

	// If the page a jump asked for fails to load, go back to the top of the list.
	const jumpFailed = jumpedPage > 0 && failed
	useEffect(() => {
		if (jumpFailed) reset(list)
	}, [jumpFailed, reset, list])

	return (letter: string) => {
		if (!canJump || !Array.isArray(letterIndex)) return false
		const page = pageOfLetter(letterIndex, letter)
		if (page === undefined) return false
		jump(list, listId, page)
		return true
	}
}

/**
 * The page of {@link ApiLimits.Library} items that holds the first item of a letter. A letter with
 * no items goes to the next letter that has some, like the paging fallback, and a letter after the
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
