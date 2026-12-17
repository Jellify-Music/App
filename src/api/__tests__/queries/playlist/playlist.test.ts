import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { InternalAxiosRequestConfig } from 'axios'
import { ItemSortBy, SortOrder } from '@jellyfin/sdk/lib/generated-client'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../../../info')
const { ApiLimits } = await import('../../../../configs/querying/index.config')
const { ApiNotAvailableError } = await import('../../../../types/errors')
const { default: AXIOS_INSTANCE } = await import('../../../../configs/networking/axios.config')
const { queryClient } = await import('../../../client')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { fetchPlaylistTracks, fetchUserPlaylists, fetchPublicPlaylists } =
	await import('../../../queries/playlist/utils')
const { sortPlaylistsByName } = await import('../../../queries/playlist/utils/sort')
const keys = await import('../../../queries/playlist/keys')
const { PlaylistTracksQuery, PublicPlaylistsQuery, UserPlaylistsQuery } =
	await import('../../../queries/playlist/queries')
const cache = await import('../../../queries/playlist/cache')

type Request = { url: string; params: URLSearchParams }

let requests: Request[] = []
let respond: (request: Request) => unknown = () => ({ Items: [] })
let failAt: number | undefined

let signals: (AbortSignal | undefined)[] = []

const adapter = async (config: InternalAxiosRequestConfig) => {
	signals.push(config.signal as AbortSignal | undefined)
	const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
	const request = { url: url.pathname, params: url.searchParams }
	requests.push(request)
	if (failAt === requests.length) {
		return Promise.reject(new Error('Network Error'))
	}
	return { data: respond(request), status: 200, statusText: 'OK', headers: {}, config }
}

AXIOS_INSTANCE.defaults.adapter = adapter
const instance = AXIOS_INSTANCE

const api = JellyfinInfo.createApi('https://a.b', 'tok', instance)
const user = { id: 'user-1', name: 'n', accessToken: 'tok' }

const createTracks = (count: number, offset = 0): BaseItemDto[] =>
	Array.from({ length: count }, (_, i) => ({ Id: `track-${offset + i}` }))

beforeEach(() => {
	requests = []
	signals = []
	respond = () => ({ Items: [] })
	failAt = undefined
	queryClient.clear()
	useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })
})

describe('playlist keys', () => {
	it('builds keys under the PLAYLISTS root', () => {
		expect(keys.PlaylistsQueryKey.map(String)).toEqual(['PLAYLISTS'])
		expect(keys.UserPlaylistsQueryKey(user)).toEqual(['PLAYLISTS', 'user', 'user-1'])
		expect(keys.UserPlaylistsQueryKey(undefined)).toEqual(['PLAYLISTS', 'user', undefined])
		expect(keys.PublicPlaylistsQueryKey()).toEqual(['PLAYLISTS', 'public'])
		expect(keys.PlaylistTracksQueryKey({ Id: 'p' })).toEqual(['PLAYLISTS', 'tracks', 'p'])
	})
})

describe('playlist query options', () => {
	it('enables queries on api, user and playlist id without stale overrides', () => {
		expect(UserPlaylistsQuery().enabled).toBe(true)
		expect(UserPlaylistsQuery(undefined).enabled).toBe(true)
		expect(PublicPlaylistsQuery().enabled).toBe(true)
		expect(PlaylistTracksQuery({ Id: 'p' }).enabled).toBe(true)
		expect(PlaylistTracksQuery({}).enabled).toBe(false)
		expect('staleTime' in UserPlaylistsQuery()).toBe(false)
		expect('gcTime' in PlaylistTracksQuery({ Id: 'p' })).toBe(false)
		useJellifyStore.setState({ server: undefined, user: undefined })
		expect(UserPlaylistsQuery().enabled).toBe(false)
		expect(PublicPlaylistsQuery().enabled).toBe(false)
		expect(PlaylistTracksQuery({ Id: 'p' }).enabled).toBe(false)
	})
})

describe('fetchUserPlaylists', () => {
	it('requests playlists and keeps those in the config directory', async () => {
		respond = () => ({
			Items: [
				{ Id: 'a', Path: '/config/data/playlists/a' },
				{ Id: 'b', Path: '/music/b.m3u' },
				{ Id: 'c' },
			],
		})

		const playlists = await fetchUserPlaylists(undefined, user, api)

		expect(playlists.map(({ Id }) => Id)).toEqual(['a'])
		const { url, params } = requests[0]
		expect(url).toBe('/Items')
		expect(params.get('userId')).toBe('user-1')
		expect(params.get('includeItemTypes')).toBe('Playlist')
		expect(params.get('recursive')).toBe('true')
		expect(params.get('enableUserData')).toBe('true')
		expect(params.getAll('sortBy')).toEqual([
			ItemSortBy.DateLastContentAdded,
			ItemSortBy.SortName,
		])
		expect(params.getAll('sortOrder')).toEqual([SortOrder.Descending, SortOrder.Ascending])
		expect(params.getAll('fields')).toEqual([
			'Path',
			'CanDelete',
			'Genres',
			'ChildCount',
			'ItemCounts',
			'DateCreated',
			'DateLastMediaAdded',
		])
	})

	it('returns an empty list without items', async () => {
		respond = () => ({})
		expect(await fetchUserPlaylists(undefined, user, api)).toEqual([])
	})

	it('rejects without an api or a user', async () => {
		useJellifyStore.setState({ server: undefined, user: undefined })
		await expect(fetchUserPlaylists(undefined, user, undefined)).rejects.toBeInstanceOf(
			ApiNotAvailableError,
		)
		await expect(fetchUserPlaylists(undefined, undefined, api)).rejects.toBe(
			'User instance not set',
		)
	})

	it('rejects on request errors', async () => {
		failAt = 1
		await expect(fetchUserPlaylists(undefined, user, api)).rejects.toThrow('Network Error')
	})
})

describe('fetchPublicPlaylists', () => {
	it('requests without userId or recursion and keeps library playlists', async () => {
		respond = () => ({
			Items: [
				{ Id: 'a', Path: '/config/data/playlists/a' },
				{ Id: 'b', Path: '/music/b.m3u' },
				{ Id: 'c' },
			],
		})

		const playlists = await fetchPublicPlaylists(undefined, api)

		expect(playlists.map(({ Id }) => Id)).toEqual(['b', 'c'])
		const { params } = requests[0]
		expect(params.get('userId')).toBeNull()
		expect(params.get('recursive')).toBeNull()
		expect(params.getAll('sortBy')).toEqual([ItemSortBy.IsFavoriteOrLiked, ItemSortBy.Random])
		expect(params.getAll('sortOrder')).toEqual([SortOrder.Ascending])
		expect(params.get('includeItemTypes')).toBe('Playlist')
		expect(params.get('enableUserData')).toBe('true')
	})

	it('rejects without an api', async () => {
		useJellifyStore.setState({ server: undefined, user: undefined })
		await expect(fetchPublicPlaylists(undefined, undefined)).rejects.toBeInstanceOf(
			ApiNotAvailableError,
		)
	})
})

describe('fetchPlaylistTracks', () => {
	it('returns tracks from a single page', async () => {
		respond = () => ({ Items: createTracks(3) })

		expect(await fetchPlaylistTracks('playlist', undefined, api)).toEqual(createTracks(3))
		expect(requests).toHaveLength(1)
		expect(requests[0].url).toBe('/Playlists/playlist/Items')
		expect(requests[0].params.getAll('fields')).toEqual([
			'MediaSources',
			'ParentId',
			'Path',
			'SortName',
		])
		expect(requests[0].params.get('enableUserData')).toBe('true')
	})

	it('pages through the whole playlist and returns every track', async () => {
		const pages = [
			createTracks(ApiLimits.Library),
			createTracks(ApiLimits.Library, ApiLimits.Library),
			createTracks(5, ApiLimits.Library * 2),
		]
		respond = () => ({ Items: pages[requests.length - 1] })

		const tracks = await fetchPlaylistTracks('playlist', undefined, api)

		expect(tracks).toHaveLength(ApiLimits.Library * 2 + 5)
		expect(requests).toHaveLength(3)
		requests.forEach(({ params }, page) => {
			expect(params.get('startIndex')).toBe(String(page * ApiLimits.Library))
			expect(params.get('limit')).toBe(String(ApiLimits.Library))
		})
	})

	it('requests user data with each page', async () => {
		respond = () => ({ Items: createTracks(ApiLimits.Library) })
		failAt = 3

		await fetchPlaylistTracks('playlist', undefined, api).catch(() => {})

		expect(requests).toHaveLength(3)
		requests.forEach(({ params }) => expect(params.get('enableUserData')).toBe('true'))
	})

	it('stops after an exactly full page followed by an empty one', async () => {
		respond = () => (requests.length === 1 ? { Items: createTracks(ApiLimits.Library) } : {})

		const tracks = await fetchPlaylistTracks('playlist', undefined, api)

		expect(tracks).toHaveLength(ApiLimits.Library)
		expect(requests).toHaveLength(2)
	})

	it('passes the abort signal to each request', async () => {
		const { signal } = new AbortController()

		await fetchPlaylistTracks('playlist', signal, api)

		expect(signals).toEqual([signal])
	})

	it('rejects without partial results when a page fails', async () => {
		respond = () => ({ Items: createTracks(ApiLimits.Library) })
		failAt = 2

		await expect(fetchPlaylistTracks('playlist', undefined, api)).rejects.toThrow(
			'Network Error',
		)
		expect(requests).toHaveLength(2)
	})

	it('throws when the api is not available', async () => {
		useJellifyStore.setState({ server: undefined, user: undefined })
		await expect(fetchPlaylistTracks('playlist', undefined, undefined)).rejects.toBeInstanceOf(
			ApiNotAvailableError,
		)
		expect(requests).toHaveLength(0)
	})
})

describe('sortPlaylistsByName', () => {
	it('sorts by sort name, falling back to name', () => {
		const playlists: BaseItemDto[] = [
			{ Id: 'charlie', Name: 'Charlie' },
			{ Id: 'the-beatles', Name: 'The Beatles', SortName: 'Beatles' },
			{ Id: 'alpha', Name: 'Alpha' },
		]

		expect(sortPlaylistsByName(playlists).map(({ Id }) => Id)).toEqual([
			'alpha',
			'the-beatles',
			'charlie',
		])
	})

	it('does not mutate the cached playlists', () => {
		const playlists: BaseItemDto[] = [
			{ Id: 'b', Name: 'B' },
			{ Id: 'a', Name: 'A' },
		]

		sortPlaylistsByName(playlists)

		expect(playlists.map(({ Id }) => Id)).toEqual(['b', 'a'])
	})
})

describe('playlist cache helpers', () => {
	const userKey = () => keys.UserPlaylistsQueryKey(user)
	const publicKey = () => keys.PublicPlaylistsQueryKey()
	const ids = (key: readonly unknown[]) =>
		queryClient.getQueryData<BaseItemDto[]>(key)?.map(({ Id }) => Id)

	it('leaves undefined caches untouched', () => {
		cache.addUserPlaylist({ Id: 'x' })
		cache.updateCachedPlaylist('x', { Name: 'n' })
		cache.removeCachedPlaylist('x')
		cache.appendPlaylistTracks({ Id: 'x' }, createTracks(1))
		cache.removePlaylistTracks({ Id: 'x' }, createTracks(1))
		cache.setPlaylistTracks({ Id: 'x' }, createTracks(1))

		expect(queryClient.getQueryData(userKey())).toBeUndefined()
		expect(queryClient.getQueryData(keys.PlaylistTracksQueryKey({ Id: 'x' }))).toBeUndefined()
	})

	it('adds, updates and removes playlists in both lists', () => {
		queryClient.setQueryData(userKey(), [{ Id: 'a', Name: 'A' }])
		queryClient.setQueryData(publicKey(), [{ Id: 'a', Name: 'A' }, { Id: 'b' }])
		queryClient.setQueryData(keys.PlaylistTracksQueryKey({ Id: 'a' }), createTracks(1))

		cache.addUserPlaylist({ Id: 'n' })
		expect(ids(userKey())).toEqual(['n', 'a'])

		cache.updateCachedPlaylist('a', { Name: 'Renamed' })
		expect(queryClient.getQueryData<BaseItemDto[]>(userKey())![1].Name).toBe('Renamed')
		expect(queryClient.getQueryData<BaseItemDto[]>(publicKey())![0].Name).toBe('Renamed')

		cache.removeCachedPlaylist('a')
		expect(ids(userKey())).toEqual(['n'])
		expect(ids(publicKey())).toEqual(['b'])
		expect(queryClient.getQueryData(keys.PlaylistTracksQueryKey({ Id: 'a' }))).toBeUndefined()
	})

	it('appends and removes tracks and moves the playlist to the front', () => {
		const playlist = { Id: 'b' }
		queryClient.setQueryData(userKey(), [{ Id: 'a' }, { Id: 'b' }])
		queryClient.setQueryData(keys.PlaylistTracksQueryKey(playlist), createTracks(2))

		cache.appendPlaylistTracks(playlist, createTracks(1, 2))
		expect(ids(keys.PlaylistTracksQueryKey(playlist))).toEqual([
			'track-0',
			'track-1',
			'track-2',
		])
		expect(ids(userKey())).toEqual(['b', 'a'])

		queryClient.setQueryData(userKey(), [{ Id: 'a' }, { Id: 'b' }])
		cache.removePlaylistTracks(playlist, [{ Id: 'track-1' }])
		expect(ids(keys.PlaylistTracksQueryKey(playlist))).toEqual(['track-0', 'track-2'])
		expect(ids(userKey())).toEqual(['b', 'a'])

		cache.setPlaylistTracks(playlist, createTracks(1, 9))
		expect(ids(keys.PlaylistTracksQueryKey(playlist))).toEqual(['track-9'])
	})

	it('invalidates tracks and the whole root', async () => {
		queryClient.setQueryData(userKey(), [{ Id: 'a' }])
		queryClient.setQueryData(keys.PlaylistTracksQueryKey({ Id: 'a' }), createTracks(1))

		await cache.invalidatePlaylistTracks({ Id: 'a' })
		expect(
			queryClient.getQueryState(keys.PlaylistTracksQueryKey({ Id: 'a' }))?.isInvalidated,
		).toBe(true)
		expect(queryClient.getQueryState(userKey())?.isInvalidated).toBe(false)

		await cache.invalidatePlaylists()
		expect(queryClient.getQueryState(userKey())?.isInvalidated).toBe(true)
	})

	it('refreshes the user playlists sorted by name, ignoring a fresh cache', async () => {
		respond = () => ({
			Items: [
				{ Id: 'b', Name: 'B', Path: '/data/b' },
				{ Id: 'a', Name: 'A', Path: '/data/a' },
			],
		})
		queryClient.setQueryData(userKey(), [{ Id: 'old' }])

		const result = await cache.refreshUserPlaylists()

		expect(result.map(({ Id }) => Id)).toEqual(['a', 'b'])
		expect(ids(userKey())).toEqual(['b', 'a'])
		expect(requests).toHaveLength(1)
	})

	it('refreshes tracks and swallows prefetch errors', async () => {
		respond = () => ({ Items: createTracks(2) })
		expect(await cache.refreshPlaylistTracks({ Id: 'p' })).toEqual(createTracks(2))

		queryClient.clear()
		failAt = requests.length + 1
		expect(await cache.prefetchPlaylistTracks({ Id: 'q' })).toBeUndefined()
	})
})
