import { beforeEach, describe, expect, it, mock } from 'bun:test'
import axios from 'axios'
import { ItemSortBy, SortOrder } from '@jellyfin/sdk/lib/generated-client'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../../../info')
const { fetchItem, fetchAlbumDiscs } = await import('../../../queries/item')
const { fetchAlbums } = await import('../../../queries/album/utils/album')
const { AlbumQueryKey, AlbumDiscsQueryKey } = await import('../../../queries/album/keys')
const { AlbumQuery } = await import('../../../queries/album/queries')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { RecentlyAddedQueryKey } = await import('../../../queries/recents/keys')

type Request = { url: string; params: URLSearchParams }

let requests: Request[] = []
let respond: (request: Request) => unknown = () => ({ Items: [], TotalRecordCount: 0 })

const instance = axios.create({
	adapter: async (config) => {
		const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
		const request = { url: url.pathname, params: url.searchParams }
		requests.push(request)
		return {
			data: respond(request),
			status: 200,
			statusText: 'OK',
			headers: {},
			config,
		}
	},
})

const api = JellyfinInfo.createApi('https://a.b', 'tok', instance)
const user = { id: 'user-1', name: 'n', accessToken: 'tok' }

beforeEach(() => {
	requests = []
	respond = () => ({ Items: [], TotalRecordCount: 0 })
})

const track = (id: string, disc?: number | null) => ({ Id: id, ParentIndexNumber: disc })

describe('album query keys', () => {
	it('uses the persisted numeric key values', () => {
		expect(AlbumQueryKey({ Id: 'a' })).toEqual([0, 'a'])
		expect(AlbumDiscsQueryKey({ Id: 'a' })).toEqual([1, 'a'])
	})

	it('builds the recently added key from user and library', () => {
		expect(RecentlyAddedQueryKey(user, { musicLibraryId: 'lib' } as never)).toEqual([
			'RECENTLY_ADDED',
			'user-1',
			'lib',
		])
		expect(RecentlyAddedQueryKey(undefined, undefined)).toEqual([
			'RECENTLY_ADDED',
			undefined,
			'ALL_MUSIC_LIBRARIES',
		])
	})
})

describe('AlbumQuery', () => {
	it('is enabled with an album id and an api, and stale after a day', () => {
		useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })
		const query = AlbumQuery({ Id: 'a' })
		expect(query.queryKey).toEqual([0, 'a'])
		expect(query.enabled).toBe(true)
		expect(query.staleTime).toBe(86_400_000)
		expect(AlbumQuery({}).enabled).toBe(false)
		useJellifyStore.setState({ server: undefined, user: undefined })
		expect(AlbumQuery({ Id: 'a' }).enabled).toBe(false)
	})
})

describe('fetchItem', () => {
	it('requests the item by id without a user id', async () => {
		respond = () => ({ Items: [{ Id: 'a' }], TotalRecordCount: 1 })
		expect(await fetchItem('a', undefined, api)).toEqual({ Id: 'a' })
		expect(requests[0].url).toBe('/Items')
		expect(requests[0].params.get('ids')).toBe('a')
		expect(requests[0].params.getAll('fields')).toEqual(['Tags', 'Genres'])
		expect(requests[0].params.get('enableUserData')).toBe('true')
		expect(requests[0].params.has('userId')).toBe(false)
	})

	it('resolves the first item when several are returned', async () => {
		respond = () => ({ Items: [{ Id: 'a' }, { Id: 'b' }], TotalRecordCount: 2 })
		expect(await fetchItem('a', undefined, api)).toEqual({ Id: 'a' })
	})

	it('rejects with the count when nothing is returned', async () => {
		expect(fetchItem('a', undefined, api)).rejects.toBe('0 items returned for ID')
		respond = () => ({ TotalRecordCount: undefined })
		expect(fetchItem('a', undefined, api)).rejects.toBe('undefined items returned for ID')
	})

	it('rejects without an id or a client', async () => {
		expect(fetchItem(undefined, undefined, api)).rejects.toBe(
			'No item ID provided or it is empty',
		)
		expect(fetchItem('', undefined, api)).rejects.toBe('No item ID provided or it is empty')
		expect(fetchItem('a', undefined, undefined)).rejects.toBe('Client not initialized')
	})
})

describe('fetchAlbumDiscs', () => {
	it('requests the children sorted by disc, track and sort name', async () => {
		await fetchAlbumDiscs(api, { Id: 'album' })
		expect(requests[0].url).toBe('/Items')
		expect(requests[0].params.get('parentId')).toBe('album')
		expect(requests[0].params.getAll('sortBy')).toEqual([
			'ParentIndexNumber',
			'IndexNumber',
			'SortName',
		])
		expect(requests[0].params.get('fields')).toBe('SortName')
		expect(requests[0].params.get('enableUserData')).toBe('true')
		for (const key of ['userId', 'limit', 'recursive'])
			expect(requests[0].params.has(key)).toBe(false)
	})

	it('groups a single disc', async () => {
		respond = () => ({ Items: [track('1', 1), track('2', 1)] })
		const discs = await fetchAlbumDiscs(api, { Id: 'album' })
		expect(discs.map((d) => d.title)).toEqual(['1'])
		expect(discs[0].data.map((t) => t.Id)).toEqual(['1', '2'])
	})

	it('groups two discs', async () => {
		respond = () => ({ Items: [track('1', 1), track('2', 2), track('3', 1)] })
		const discs = await fetchAlbumDiscs(api, { Id: 'album' })
		expect(discs.map((d) => d.title)).toEqual(['1', '2'])
		expect(discs[0].data.map((t) => t.Id)).toEqual(['1', '3'])
		expect(discs[1].data.map((t) => t.Id)).toEqual(['2'])
	})

	it('puts tracks without a disc number in every disc', async () => {
		respond = () => ({ Items: [track('1', 1), track('2', 2), track('3'), track('4', 0)] })
		const discs = await fetchAlbumDiscs(api, { Id: 'album' })
		expect(discs.map((d) => d.title)).toEqual(['0', '1', '2', 'undefined'])
		expect(discs[0].data.map((t) => t.Id)).toEqual(['3', '4'])
		expect(discs[1].data.map((t) => t.Id)).toEqual(['1', '3', '4'])
		expect(discs[2].data.map((t) => t.Id)).toEqual(['2', '3', '4'])
		expect(discs[3].data.map((t) => t.Id)).toEqual(['3', '4'])
	})

	it('titles a section undefined or null when no track has a disc number', async () => {
		respond = () => ({ Items: [track('1'), track('2')] })
		const discs = await fetchAlbumDiscs(api, { Id: 'album' })
		expect(discs.map((d) => d.title)).toEqual(['undefined'])
		expect(discs[0].data.map((t) => t.Id)).toEqual(['1', '2'])

		respond = () => ({ Items: [track('1', null)] })
		expect((await fetchAlbumDiscs(api, { Id: 'album' })).map((d) => d.title)).toEqual(['null'])
	})

	it('returns no discs for an empty list and one empty disc for a missing list', async () => {
		respond = () => ({ Items: [] })
		expect(await fetchAlbumDiscs(api, { Id: 'album' })).toEqual([])
		respond = () => ({})
		expect(await fetchAlbumDiscs(api, { Id: 'album' })).toEqual([{ title: '1', data: [] }])
	})

	it('rejects without an album id or a client', async () => {
		expect(fetchAlbumDiscs(api, {})).rejects.toBe('No album ID provided')
		expect(fetchAlbumDiscs(undefined, { Id: 'album' })).rejects.toBe('Client not initialized')
	})
})

describe('fetchAlbums', () => {
	it('requests a page of library albums', async () => {
		respond = () => ({ Items: [{ Id: 'a' }] })
		const albums = await fetchAlbums(
			api,
			user,
			{ musicLibraryId: 'lib' } as never,
			2,
			true,
			[ItemSortBy.Album],
			[SortOrder.Descending],
			2000,
			2002,
		)
		expect(albums).toEqual([{ Id: 'a' }])
		const { params } = requests[0]
		expect(params.get('parentId')).toBe('lib')
		expect(params.get('includeItemTypes')).toBe('MusicAlbum')
		expect(params.get('userId')).toBe('user-1')
		expect(params.get('sortBy')).toBe('Album')
		expect(params.get('sortOrder')).toBe('Descending')
		expect(params.get('startIndex')).toBe('800')
		expect(params.get('limit')).toBe('400')
		expect(params.get('isFavorite')).toBe('true')
		expect(params.get('fields')).toBe('SortName')
		expect(params.get('recursive')).toBe('true')
		expect(params.getAll('years')).toEqual(['2000', '2001', '2002'])
		expect(params.get('enableUserData')).toBe('true')
	})

	it('defaults to ascending sort name and omits empty filters', async () => {
		await fetchAlbums(api, user, undefined, 0, undefined)
		const { params } = requests[0]
		expect(params.get('sortBy')).toBe('SortName')
		expect(params.get('sortOrder')).toBe('Ascending')
		for (const key of ['parentId', 'isFavorite', 'years']) expect(params.has(key)).toBe(false)
	})

	it('rejects without a client or a user', async () => {
		expect(fetchAlbums(undefined, user, undefined, 0, undefined)).rejects.toBe(
			'No API instance provided',
		)
		expect(fetchAlbums(api, undefined, undefined, 0, undefined)).rejects.toBe(
			'No user provided',
		)
	})
})
