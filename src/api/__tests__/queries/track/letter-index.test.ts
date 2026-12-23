import { describe, expect, it, mock } from 'bun:test'
import type { Api } from '@jellyfin/sdk'
import { ApiLimits } from '../../../../configs/querying/index.config'
import type { JellifyUser } from '../../../../types/JellifyUser'
import {
	fetchTracksLetterIndex,
	pageOfLetter,
	tracksListId,
	useTracksStartPage,
	type LetterIndexEntry,
} from '../../../queries/track/letter-index'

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

describe('fetchTracksLetterIndex', () => {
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
		expect(await fetchTracksLetterIndex(api, user, { musicLibraryId: 'lib' }, false)).toEqual(
			index,
		)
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
		await fetchTracksLetterIndex(api, user, undefined, true)
		expect((fetch.mock.calls[0] as [string, { params: unknown }])[1].params).toEqual({
			userId: 'user-1',
			includeItemTypes: 'Audio',
			sortBy: 'Name',
			isFavorite: true,
		})
	})

	it('fails when the request fails, so the failure is not kept as an answer', async () => {
		const { api } = apiAnswering(() =>
			Promise.reject(
				Object.assign(new Error('Request failed with status code 500'), {
					response: { status: 500 },
				}),
			),
		)
		await expect(fetchTracksLetterIndex(api, user, undefined, false)).rejects.toThrow('500')
	})

	it('returns null for an answer without letters, and drops malformed entries', async () => {
		const { api: html } = apiAnswering(() => Promise.resolve({ data: '<html>' }))
		expect(await fetchTracksLetterIndex(html, user, undefined, false)).toBeNull()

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
		expect(await fetchTracksLetterIndex(api, user, undefined, false)).toEqual([
			{ Letter: 'A', StartIndex: 0, Count: 2 },
		])
	})
})

describe('useTracksStartPage', () => {
	it('remembers the page of a jump with the list it was made on, until reset', () => {
		const store = useTracksStartPage.getState()
		store.jump('list-a', 6)
		expect(useTracksStartPage.getState()).toMatchObject({ listId: 'list-a', startPage: 6 })
		useTracksStartPage.getState().reset()
		expect(useTracksStartPage.getState()).toMatchObject({ listId: undefined, startPage: 0 })
	})
})

describe('tracksListId', () => {
	it('differs whenever the library, order or a filter differs', () => {
		const base = tracksListId('lib', 'Name', false, { isFavorites: undefined })
		expect(tracksListId('lib', 'Name', false, { isFavorites: undefined })).toBe(base)
		expect(tracksListId('other', 'Name', false, { isFavorites: undefined })).not.toBe(base)
		expect(tracksListId('lib', 'SortName', false, { isFavorites: undefined })).not.toBe(base)
		expect(tracksListId('lib', 'Name', true, { isFavorites: undefined })).not.toBe(base)
		expect(tracksListId('lib', 'Name', false, { isFavorites: true })).not.toBe(base)
		expect(tracksListId(undefined, 'Name', false, {})).not.toBe(
			tracksListId('lib', 'Name', false, {}),
		)
	})
})
