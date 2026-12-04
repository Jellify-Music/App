import { beforeEach, describe, expect, it, mock } from 'bun:test'

const getItems = mock((..._args: unknown[]) => Promise.resolve({ data: { Items: [{ Id: 'a' }] } }))
mock.module('@jellyfin/sdk/lib/utils/api', () => ({ getLibraryApi: () => ({ getItems }) }))

const { default: fetchTracks } = await import('../../../queries/track/utils')

const api = {} as never
const user = { id: 'user-1' } as never
const library = { musicLibraryId: 'lib' } as never
const signal = new AbortController().signal

beforeEach(() => getItems.mockClear())

describe('fetchTracks', () => {
	it('requests a page of tracks', async () => {
		const items = await fetchTracks(
			api,
			user,
			library,
			2,
			true,
			true,
			undefined,
			undefined,
			'artist',
			['g'],
			2000,
			2001,
			signal,
		)
		expect(items).toEqual([{ Id: 'a' }])
		expect(getItems.mock.calls[0]).toEqual([
			{
				includeItemTypes: ['Audio'],
				parentId: 'lib',
				userId: 'user-1',
				recursive: true,
				filters: ['IsFavorite', 'IsUnplayed'],
				limit: 400,
				startIndex: 800,
				sortBy: ['Name'],
				sortOrder: ['Ascending'],
				fields: ['SortName'],
				artistIds: ['artist'],
				genreIds: ['g'],
				years: [2000, 2001],
				enableUserData: true,
			},
			{ signal },
		])
	})

	it('omits empty filters and forces Name over SortName', async () => {
		await fetchTracks(
			api,
			user,
			undefined,
			0,
			false,
			undefined,
			'SortName' as never,
			'Descending' as never,
			undefined,
			[],
		)
		const params = getItems.mock.calls[0][0] as Record<string, unknown>
		expect(params.filters).toBeUndefined()
		expect(params.genreIds).toBeUndefined()
		expect(params.artistIds).toBeUndefined()
		expect(params.years).toBeUndefined()
		expect(params.sortBy).toEqual(['Name'])
		expect(params.sortOrder).toEqual(['Descending'])
	})

	it('keeps other sort fields', async () => {
		await fetchTracks(api, user, library, 0, undefined, undefined, 'Album' as never)
		expect((getItems.mock.calls[0][0] as { sortBy: string[] }).sortBy).toEqual(['Album'])
	})

	it('rejects without an api or user', async () => {
		expect(fetchTracks(undefined, user, library, 0, false, false)).rejects.toBe(
			'Client instance not set',
		)
		expect(fetchTracks(api, undefined, library, 0, false, false)).rejects.toBe(
			'User instance not set',
		)
	})

	it('rejects and rethrows request errors', async () => {
		const error = new Error('boom')
		getItems.mockImplementationOnce(() => Promise.reject(error))
		const spy = mock(() => {})
		const original = console.error
		console.error = spy
		await expect(fetchTracks(api, user, library, 0, false, false)).rejects.toBe(error)
		console.error = original
		expect(spy).toHaveBeenCalledWith(error)
	})
})
