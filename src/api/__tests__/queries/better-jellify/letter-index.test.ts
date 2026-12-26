import { describe, expect, it, mock } from 'bun:test'
import type { Api } from '@jellyfin/sdk'
import { ApiLimits } from '../../../../configs/querying/index.config'
import type { JellifyUser } from '../../../../types/JellifyUser'
import {
	fetchLetterIndex,
	libraryListId,
	pageOfLetter,
	useLibraryStartPage,
	type LetterIndexEntry,
} from '../../../queries/better-jellify/letter-index'

// Letters as GET /BetterJellify/LetterIndex returns them for 4,000 tracks sorted by Name.
const index: LetterIndexEntry[] = [
	{ Letter: '#', StartIndex: 0, Count: 77 },
	{ Letter: 'A', StartIndex: 77, Count: 88 },
	{ Letter: 'B', StartIndex: 165, Count: 222 },
	{ Letter: 'R', StartIndex: 2214, Count: 201 },
	{ Letter: 'S', StartIndex: 2415, Count: 640 },
	{ Letter: 'Z', StartIndex: 3958, Count: 42 },
]

describe('pageOfLetter', () => {
	it('returns the page that holds the letter’s first track', () => {
		expect(ApiLimits.Library).toBe(400)
		expect(pageOfLetter(index, 'S')).toBe(6)
		expect(pageOfLetter(index, 'B')).toBe(0)
		expect(pageOfLetter(index, 'Z')).toBe(9)
	})

	it('accepts the lowercase letter the alphabet bar passes', () => {
		expect(pageOfLetter(index, 's')).toBe(6)
		expect(pageOfLetter(index, '#')).toBe(0)
	})

	it('goes to the next letter with tracks when a letter has none', () => {
		expect(pageOfLetter(index, 'C')).toBe(Math.floor(2214 / 400))
		expect(pageOfLetter(index, 'T')).toBe(Math.floor(3958 / 400))
	})

	it('goes to the last page after the last letter with tracks', () => {
		// R and S end at track 3054: page 7.
		expect(pageOfLetter(index.slice(0, 5), 'Y')).toBe(7)
		expect(pageOfLetter([], 'A')).toBeUndefined()
	})
})

describe('fetchLetterIndex', () => {
	const user = { id: 'user-1' } as JellifyUser
	const apiAnswering = (get: (url: string, config: unknown) => Promise<unknown>) => {
		const fetch = mock(get)
		const api = {
			basePath: 'http://server:8096',
			authorizationHeader: 'MediaBrowser Token="t"',
			axiosInstance: { get: fetch },
		} as unknown as Api
		return { api, fetch }
	}

	it('asks the plugin for the tracks sorted by Name in the chosen library', async () => {
		const { api, fetch } = apiAnswering(() => Promise.resolve({ data: { Letters: index } }))
		expect(
			await fetchLetterIndex(api, user, { musicLibraryId: 'lib' }, 'tracks', 'Name', false),
		).toEqual(index)
		const [url, config] = fetch.mock.calls[0] as [string, { params: unknown; headers: unknown }]
		expect(url).toBe('http://server:8096/BetterJellify/LetterIndex')
		expect(config.headers).toEqual({ Authorization: 'MediaBrowser Token="t"' })
		expect(config.params).toEqual({
			userId: 'user-1',
			parentId: 'lib',
			includeItemTypes: 'Audio',
			sortBy: 'Name',
		})
	})

	it('covers every library without a chosen one, and only favourites when filtered', async () => {
		const { api, fetch } = apiAnswering(() => Promise.resolve({ data: { Letters: [] } }))
		await fetchLetterIndex(api, user, undefined, 'tracks', 'Name', true)
		expect((fetch.mock.calls[0] as [string, { params: unknown }])[1].params).toEqual({
			userId: 'user-1',
			includeItemTypes: 'Audio',
			sortBy: 'Name',
			isFavorite: true,
		})
	})

	it('asks for albums in the list’s order, and for album artists by SortName', async () => {
		const { api, fetch } = apiAnswering(() => Promise.resolve({ data: { Letters: [] } }))
		await fetchLetterIndex(api, user, { musicLibraryId: 'lib' }, 'albums', 'SortName', true)
		await fetchLetterIndex(api, user, undefined, 'artists', 'SortName', false)
		const params = fetch.mock.calls.map(
			(call) => (call as [string, { params: unknown }])[1].params,
		)
		expect(params).toEqual([
			{
				userId: 'user-1',
				parentId: 'lib',
				includeItemTypes: 'MusicAlbum',
				sortBy: 'SortName',
				isFavorite: true,
			},
			{ userId: 'user-1', includeItemTypes: 'MusicArtist', sortBy: 'SortName' },
		])
	})

	it('fails when the request fails, so the failure is not kept as an answer', async () => {
		const { api } = apiAnswering(() =>
			Promise.reject(
				Object.assign(new Error('Request failed with status code 500'), {
					response: { status: 500 },
				}),
			),
		)
		await expect(
			fetchLetterIndex(api, user, undefined, 'tracks', 'Name', false),
		).rejects.toThrow('500')
	})

	it('returns null for an answer without letters, and drops malformed entries', async () => {
		const { api: html } = apiAnswering(() => Promise.resolve({ data: '<html>' }))
		expect(await fetchLetterIndex(html, user, undefined, 'tracks', 'Name', false)).toBeNull()

		const { api } = apiAnswering(() =>
			Promise.resolve({
				data: {
					Letters: [
						{ Letter: 'A', StartIndex: 0, Count: 2 },
						{ Letter: 'B', StartIndex: -1, Count: 1 },
						{ Letter: 'C', StartIndex: '5', Count: 1 },
						{ Letter: 'D', StartIndex: 7, Count: 0 },
						{ Letter: 'E', StartIndex: 9 },
						null,
					],
				},
			}),
		)
		expect(await fetchLetterIndex(api, user, undefined, 'tracks', 'Name', false)).toEqual([
			{ Letter: 'A', StartIndex: 0, Count: 2 },
		])
	})
})

describe('useLibraryStartPage', () => {
	it('remembers the page of a jump with the list it was made on, until reset', () => {
		useLibraryStartPage.getState().jump('tracks', 'list-a', 6)
		expect(useLibraryStartPage.getState().jumps.tracks).toEqual({
			listId: 'list-a',
			startPage: 6,
		})
		useLibraryStartPage.getState().reset('tracks')
		expect(useLibraryStartPage.getState().jumps.tracks).toBeUndefined()
	})

	it('keeps a jump on each list, so a jump on one tab leaves the others where they were', () => {
		useLibraryStartPage.getState().jump('tracks', 'tracks-list', 6)
		useLibraryStartPage.getState().jump('albums', 'albums-list', 2)
		useLibraryStartPage.getState().jump('artists', 'artists-list', 1)
		useLibraryStartPage.getState().reset('albums')
		expect(useLibraryStartPage.getState().jumps).toEqual({
			tracks: { listId: 'tracks-list', startPage: 6 },
			artists: { listId: 'artists-list', startPage: 1 },
		})
		useLibraryStartPage.getState().reset('tracks')
		useLibraryStartPage.getState().reset('artists')
	})
})

describe('libraryListId', () => {
	it('differs whenever the list, library, order or a filter differs', () => {
		const base = libraryListId('tracks', 'lib', 'Name', false, { isFavorites: undefined })
		expect(libraryListId('tracks', 'lib', 'Name', false, { isFavorites: undefined })).toBe(base)
		expect(libraryListId('albums', 'lib', 'Name', false, { isFavorites: undefined })).not.toBe(
			base,
		)
		expect(
			libraryListId('tracks', 'other', 'Name', false, { isFavorites: undefined }),
		).not.toBe(base)
		expect(
			libraryListId('tracks', 'lib', 'SortName', false, { isFavorites: undefined }),
		).not.toBe(base)
		expect(libraryListId('tracks', 'lib', 'Name', true, { isFavorites: undefined })).not.toBe(
			base,
		)
		expect(libraryListId('tracks', 'lib', 'Name', false, { isFavorites: true })).not.toBe(base)
		expect(libraryListId('tracks', undefined, 'Name', false, {})).not.toBe(
			libraryListId('tracks', 'lib', 'Name', false, {}),
		)
	})
})
