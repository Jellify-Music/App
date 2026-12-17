import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { QueryAges } from '../../../../constants/durations'
import { ItemSortBy, SortOrder } from '@jellyfin/sdk/lib/generated-client'

const getItems = mock((..._args: unknown[]) => Promise.resolve({ data: { Items: [{ Id: 'a' }] } }))
const getAlbumArtists = mock((..._args: unknown[]) =>
	Promise.resolve({ data: { Items: [{ Id: 'x' }] } }),
)
let api: unknown = {}

mock.module('../../../../stores/auth/utils', () => ({
	getApi: () => api,
	getLibrary: () => undefined,
}))
mock.module('@jellyfin/sdk/lib/utils/api', () => ({
	getLibraryApi: () => ({ getItems }),
	getArtistApi: () => ({ getAlbumArtists }),
}))

const { fetchArtistAlbums, fetchArtistFeaturedOn, fetchArtists } =
	await import('../../../queries/artist/utils/artist')

const artist = { Id: 'artist-1' }
const signal = new AbortController().signal

beforeEach(() => {
	api = {}
	getItems.mockClear()
	getAlbumArtists.mockClear()
})

describe('fetchArtistAlbums', () => {
	it('requests the artist albums', async () => {
		const items = await fetchArtistAlbums(artist, 'lib', signal)
		expect(items).toEqual([{ Id: 'a' }])
		expect(getItems.mock.calls[0]).toEqual([
			{
				parentId: 'lib',
				includeItemTypes: ['MusicAlbum'],
				recursive: true,
				excludeItemIds: ['artist-1'],
				sortBy: ['PremiereDate', 'ProductionYear', 'SortName'],
				sortOrder: ['Descending'],
				albumArtistIds: ['artist-1'],
				fields: ['ChildCount'],
				enableUserData: true,
			},
			{ signal },
		])
	})

	it('rejects without an api', async () => {
		api = undefined
		expect(fetchArtistAlbums(artist)).rejects.toBe('No API instance provided')
	})
})

describe('fetchArtistFeaturedOn', () => {
	it('requests albums by contributing artist', async () => {
		await fetchArtistFeaturedOn(undefined, artist, signal)
		expect(getItems.mock.calls[0]).toEqual([
			{
				parentId: undefined,
				includeItemTypes: ['MusicAlbum'],
				recursive: true,
				excludeItemIds: ['artist-1'],
				sortBy: ['PremiereDate', 'ProductionYear', 'SortName'],
				sortOrder: ['Descending'],
				contributingArtistIds: ['artist-1'],
				fields: ['ParentId', 'ChildCount'],
				enableUserData: true,
			},
			{ signal },
		])
	})

	it('rejects without an api', async () => {
		api = undefined
		expect(fetchArtistFeaturedOn('lib', artist)).rejects.toBe('No API instance provided')
	})
})

describe('fetchArtists', () => {
	const user = { id: 'u', name: 'n', accessToken: 't' }

	it('requests a page of album artists', async () => {
		const items = await fetchArtists(
			user,
			{ musicLibraryId: 'lib' } as never,
			2,
			true,
			[ItemSortBy.SortName],
			[SortOrder.Descending],
			signal,
		)
		expect(items).toEqual([{ Id: 'x' }])
		expect(getAlbumArtists.mock.calls[0]).toEqual([
			{
				parentId: 'lib',
				userId: 'u',
				sortBy: ['SortName'],
				sortOrder: ['Descending'],
				startIndex: 800,
				limit: 400,
				isFavorite: true,
				fields: ['SortName', 'Genres'],
				enableImages: true,
				enableImageTypes: ['Backdrop', 'Primary'],
				imageTypeLimit: 1,
				enableUserData: true,
			},
			{ signal },
		])
	})

	it('defaults to ascending sort name', async () => {
		await fetchArtists(user, undefined, 0, undefined)
		const params = (getAlbumArtists.mock.calls[0] as unknown[])[0] as Record<string, unknown>
		expect(params.sortBy).toEqual(['SortName'])
		expect(params.sortOrder).toEqual(['Ascending'])
		expect(params.startIndex).toBe(0)
	})

	it('rejects without an api or user', async () => {
		api = undefined
		expect(fetchArtists(user, undefined, 0, undefined)).rejects.toBe('No API instance provided')
		api = {}
		expect(fetchArtists(undefined, undefined, 0, undefined)).rejects.toBe('No user provided')
	})
})

const { artistAlbumsQuery, artistQuery } = await import('../../../queries/artist/queries')
describe('artist queries', () => {
	it('artistQuery has no guard or ages', () => {
		const query = artistQuery('a')
		expect(query.queryKey).toEqual(['ARTIST_BY_ID', 'a'])
		expect(query.enabled).toBeUndefined()
		expect(query.gcTime).toBeUndefined()
		expect(query.staleTime).toBeUndefined()
	})

	it('artistAlbumsQuery keys by library and keeps a week', () => {
		const query = artistAlbumsQuery({ Id: 'a' }, { musicLibraryId: 'lib' } as never)
		expect(query.queryKey).toEqual(['ARTIST_ALBUMS', 'a', 'lib'])
		expect(query.enabled).toBe(true)
		expect(query.gcTime).toBe(QueryAges.OneWeek)
	})

	it('artistAlbumsQuery is disabled without an artist id', () => {
		expect(artistAlbumsQuery({}, undefined).enabled).toBe(false)
		expect(artistAlbumsQuery({ Id: 'a' }, undefined).queryKey).toEqual([
			'ARTIST_ALBUMS',
			'a',
			'ALL_MUSIC_LIBRARIES',
		])
	})
})
