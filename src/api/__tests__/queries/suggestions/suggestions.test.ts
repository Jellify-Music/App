import { beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../../../info')
const { queryClient } = await import('../../../client')
const { default: AXIOS_INSTANCE } = await import('../../../../configs/networking/axios.config')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { SuggestionQueryKeys } = await import('../../../queries/suggestions/keys')
const { DiscoverAlbumsQuery, DiscoverArtistsQuery } =
	await import('../../../queries/suggestions/queries')
const { fetchAlbumSuggestions, fetchArtistSuggestions, fetchSearchSuggestions } =
	await import('../../../queries/suggestions/utils/suggestions')
const { default: fetchSimilarArtists, fetchSimilarItems } =
	await import('../../../queries/suggestions/utils/similar')
const { fetchRecentlyAdded } = await import('../../../queries/recents/utils')
const { RecentlyAddedQuery, ensureRecentlyAddedQueryData } =
	await import('../../../queries/album/queries')
const { MusicLibraryQueryKey } = await import('../../../queries/libraries/keys')

type Request = { url: string; params: URLSearchParams }

let requests: Request[] = []
let respond: (request: Request) => unknown = () => ({ Items: [] })

AXIOS_INSTANCE.defaults.adapter = async (config) => {
	const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
	const request = { url: url.pathname, params: url.searchParams }
	requests.push(request)
	return { data: respond(request), status: 200, statusText: 'OK', headers: {}, config }
}

const api = JellyfinInfo.createApi('https://a.b', 'tok', AXIOS_INSTANCE)
const user = { id: 'user-1', name: 'n', accessToken: 'tok' }
const library = { musicLibraryId: 'lib' } as never

const signIn = () => {
	useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })
}

const signOut = () => {
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
}

beforeEach(() => {
	requests = []
	respond = () => ({ Items: [] })
	queryClient.clear()
	signOut()
})

describe('suggestion query keys', () => {
	it('uses the persisted key values', () => {
		expect(SuggestionQueryKeys.InfiniteArtistSuggestions as string).toBe(
			'INFINITE_ARTIST_SUGGESTIONS',
		)
		expect(SuggestionQueryKeys.SearchSuggestions as string).toBe('SEARCH_SUGGESTIONS')
		expect(SuggestionQueryKeys.SimilarItems as string).toBe('SIMILAR_ITEMS')
		expect(SuggestionQueryKeys.InfiniteAlbumSuggestions as string).toBe(
			'INFINITE_ALBUM_SUGGESTIONS',
		)
	})

	it('builds discover keys from user and library', () => {
		expect(DiscoverArtistsQuery(user, library).queryKey).toEqual([
			'INFINITE_ARTIST_SUGGESTIONS',
			'user-1',
			'lib',
		])
		expect(DiscoverAlbumsQuery(undefined, undefined).queryKey).toEqual([
			'INFINITE_ALBUM_SUGGESTIONS',
			undefined,
			MusicLibraryQueryKey(undefined),
		])
	})
})

describe('discover query options', () => {
	it('pages while the last page has items and keeps two pages', () => {
		for (const query of [
			DiscoverArtistsQuery(user, library),
			DiscoverAlbumsQuery(user, library),
		]) {
			expect(query.maxPages).toBe(2)
			expect(query.initialPageParam).toBe(0)
			expect(query.getNextPageParam([{}] as never, [], 3, [])).toBe(4)
			expect(query.getNextPageParam([], [], 3, [])).toBeUndefined()
			expect(
				query.select!({ pages: [[{ Id: 'a' }], [{ Id: 'b' }]], pageParams: [] } as never),
			).toEqual([{ Id: 'a' }, { Id: 'b' }])
		}
	})
})

describe('fetchSearchSuggestions', () => {
	it('requests ten random favourite-first items', async () => {
		signIn()
		respond = () => ({ Items: [{ Id: 'a' }] })
		expect(await fetchSearchSuggestions(user, 'lib')).toEqual([{ Id: 'a' }])
		const { url, params } = requests[0]
		expect(url).toBe('/Items')
		expect(params.get('parentId')).toBe('lib')
		expect(params.get('userId')).toBe('user-1')
		expect(params.get('recursive')).toBe('true')
		expect(params.get('limit')).toBe('10')
		expect(params.getAll('includeItemTypes')).toEqual([
			'MusicArtist',
			'Playlist',
			'Audio',
			'MusicAlbum',
		])
		expect(params.getAll('sortBy')).toEqual(['IsFavoriteOrLiked', 'Random'])
		expect(params.getAll('fields')).toEqual(['ChildCount', 'SortName', 'Genres'])
		expect(params.get('enableUserData')).toBe('true')
	})

	it('resolves an empty list without items', async () => {
		signIn()
		respond = () => ({})
		expect(await fetchSearchSuggestions(user, undefined)).toEqual([])
		expect(requests[0].params.has('parentId')).toBe(false)
	})

	it('rejects without a client or a user', async () => {
		expect(fetchSearchSuggestions(user, 'lib')).rejects.toBe('Client instance not set')
		signIn()
		expect(fetchSearchSuggestions(undefined, 'lib')).rejects.toBe('User has not been set')
	})
})

describe('fetchArtistSuggestions', () => {
	it('requests a random page of album artists', async () => {
		signIn()
		respond = () => ({ Items: [{ Id: 'a' }] })
		expect(await fetchArtistSuggestions(user, 'lib', 2)).toEqual([{ Id: 'a' }])
		const { url, params } = requests[0]
		expect(url).toBe('/Artists/AlbumArtists')
		expect(params.get('parentId')).toBe('lib')
		expect(params.get('userId')).toBe('user-1')
		expect(params.get('limit')).toBe('50')
		expect(params.get('startIndex')).toBe('100')
		expect(params.getAll('fields')).toEqual(['ChildCount', 'SortName', 'Genres'])
		expect(params.get('sortBy')).toBe('Random')
		expect(params.get('enableImages')).toBe('true')
		expect(params.getAll('enableImageTypes')).toEqual(['Backdrop', 'Primary'])
		expect(params.get('imageTypeLimit')).toBe('1')
		expect(params.get('enableUserData')).toBe('true')
	})

	it('rejects without a client or a user', async () => {
		expect(fetchArtistSuggestions(user, 'lib', 0)).rejects.toBe('Client instance not set')
		signIn()
		expect(fetchArtistSuggestions(undefined, 'lib', 0)).rejects.toBe('User has not been set')
	})
})

describe('fetchAlbumSuggestions', () => {
	it('requests a random page of albums', async () => {
		signIn()
		respond = () => ({ Items: [{ Id: 'a' }] })
		expect(await fetchAlbumSuggestions(user, 'lib', 1)).toEqual([{ Id: 'a' }])
		const { url, params } = requests[0]
		expect(url).toBe('/Items')
		expect(params.get('parentId')).toBe('lib')
		expect(params.get('recursive')).toBe('true')
		expect(params.get('userId')).toBe('user-1')
		expect(params.get('limit')).toBe('50')
		expect(params.get('startIndex')).toBe('50')
		expect(params.get('includeItemTypes')).toBe('MusicAlbum')
		expect(params.getAll('sortBy')).toEqual(['Random', 'SortName'])
		expect(params.get('sortOrder')).toBe('Ascending')
		expect(params.get('enableUserData')).toBe('true')
	})

	it('rejects without a client or a user', async () => {
		expect(fetchAlbumSuggestions(user, 'lib', 0)).rejects.toBe('Client instance not set')
		signIn()
		expect(fetchAlbumSuggestions(undefined, 'lib', 0)).rejects.toBe('User has not been set')
	})
})

describe('similar items', () => {
	it('requests similar artists', async () => {
		signIn()
		respond = () => ({ Items: [{ Id: 's' }] })
		expect(await fetchSimilarArtists(user, 'artist')).toEqual([{ Id: 's' }])
		expect(requests[0].url).toBe('/Artists/artist/Similar')
		expect(requests[0].params.get('userId')).toBe('user-1')
		expect(requests[0].params.get('limit')).toBe('30')
	})

	it('requests similar items with a custom limit', async () => {
		signIn()
		respond = () => ({})
		expect(await fetchSimilarItems(user, 'item', 5)).toEqual([])
		expect(requests[0].url).toBe('/Items/item/Similar')
		expect(requests[0].params.get('limit')).toBe('5')
	})

	it('rejects without a client or a user', async () => {
		expect(fetchSimilarArtists(user, 'a')).rejects.toBe('Client has not been set')
		signIn()
		expect(fetchSimilarItems(undefined, 'a')).rejects.toBe('User has not been set')
	})
})

describe('fetchRecentlyAdded', () => {
	const latest = (request: Request) =>
		request.params.get('parentId') === 'music-a'
			? [
					{ Id: 'a-new', DateCreated: '2026-11-03T00:00:00Z' },
					{ Id: 'a-old', DateCreated: '2026-01-01T00:00:00Z' },
				]
			: [{ Id: 'b-newest', DateCreated: '2026-11-05T00:00:00Z' }]

	it('keeps the newest albums added across music libraries', async () => {
		signIn()
		respond = (request) =>
			request.url.endsWith('/UserViews')
				? {
						Items: [
							{ Id: 'music-a', CollectionType: 'music' },
							{ Id: 'movies', CollectionType: 'movies' },
							{ Id: 'music-b', CollectionType: 'music' },
						],
					}
				: latest(request)

		const albums = await fetchRecentlyAdded(api, undefined, 0)

		const parents = requests
			.filter(({ url }) => url === '/Items/Latest')
			.map(({ params }) => params.get('parentId'))
		expect(parents).toEqual(['music-a', 'music-b'])
		expect(albums.map(({ Id }) => Id)).toEqual(['b-newest', 'a-new', 'a-old'])
	})

	it('requests the latest albums of the selected library alone', async () => {
		respond = () => [{ Id: 'x' }]
		expect(await fetchRecentlyAdded(api, library, 0)).toEqual([{ Id: 'x' }])
		expect(requests).toHaveLength(1)
		const { url, params } = requests[0]
		expect(url).toBe('/Items/Latest')
		expect(params.get('parentId')).toBe('lib')
		expect(params.get('limit')).toBe('50')
		expect(params.get('enableUserData')).toBe('true')
		expect(params.get('includeItemTypes')).toBe('MusicAlbum')
		expect(params.getAll('fields')).toEqual(['ParentId', 'Tags', 'DateCreated'])
	})

	it('slices merged albums to fifty', async () => {
		signIn()
		respond = (request) =>
			request.url.endsWith('/UserViews')
				? {
						Items: [
							{ Id: 'music-a', CollectionType: 'music' },
							{ Id: 'music-b', CollectionType: 'music' },
						],
					}
				: Array.from({ length: 50 }, (_, i) => ({
						Id: `${request.params.get('parentId')}-${i}`,
						DateCreated: `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
					}))
		expect(await fetchRecentlyAdded(api, undefined, 0)).toHaveLength(50)
	})

	it('rejects without a client', async () => {
		const error = spyOnConsoleError()
		expect(fetchRecentlyAdded(undefined, library, 0)).rejects.toThrow('Client instance not set')
		error.restore()
	})
})

describe('RecentlyAddedQuery', () => {
	it('pages while the last page has items and flattens pages', () => {
		const query = RecentlyAddedQuery(api, user, library)
		expect(query.queryKey).toEqual(['RECENTLY_ADDED', 'user-1', 'lib'])
		expect(query.initialPageParam).toBe(0)
		expect(query.getNextPageParam([{}] as never, [], 0, [])).toBe(1)
		expect(query.getNextPageParam([], [], 1, [])).toBeUndefined()
		expect(
			query.select!({ pages: [[{ Id: 'a' }], [{ Id: 'a' }]], pageParams: [] } as never),
		).toEqual([{ Id: 'a' }, { Id: 'a' }])
	})

	it('reads cached data without refetching', async () => {
		signIn()
		queryClient.setQueryData(['RECENTLY_ADDED', 'user-1', 'ALL_MUSIC_LIBRARIES'], {
			pages: [[{ Id: 'cached' }]],
			pageParams: [0],
		})
		const data = await ensureRecentlyAddedQueryData()
		expect(data).toEqual([{ Id: 'cached' }])
		expect(requests).toHaveLength(0)
	})
})

function spyOnConsoleError() {
	const original = console.error
	console.error = () => {}
	return { restore: () => (console.error = original) }
}
