import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { BaseItemKind, CollectionType } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../../../info')
const { queryClient } = await import('../../../client')
const { default: AXIOS_INSTANCE } = await import('../../../../configs/networking/axios.config')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { fetchAlbums } = await import('../../../queries/album/utils/album')
const { ALL_MUSIC_LIBRARIES, MusicLibraryQueryKey } =
	await import('../../../queries/libraries/keys')
const { fetchRecentlyAdded } = await import('../../../queries/recents/utils')
const { fetchLibraryYears } = await import('../../../queries/years/utils')
const { fetchGenres, sortGenres } = await import('../../../queries/genre/utils')

type Request = { url: string; params: URLSearchParams }

let requests: Request[] = []
let respond: (request: Request) => unknown = () => ({})

AXIOS_INSTANCE.defaults.adapter = async (config) => {
	const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
	const request = { url: url.pathname, params: url.searchParams }
	requests.push(request)
	return { data: respond(request), status: 200, statusText: 'OK', headers: {}, config }
}

const api = JellyfinInfo.createApi('https://a.b', 'tok', AXIOS_INSTANCE)
const user = { id: 'user', name: 'n', accessToken: 'tok' }
const selectedLibrary = { musicLibraryId: 'music-a' }

const userViews = {
	Items: [
		{ Id: 'music-a', CollectionType: CollectionType.Music },
		{ Id: 'movies', CollectionType: CollectionType.Movies },
		{ Id: 'music-b', CollectionType: CollectionType.Music },
	],
}

const parentIds = (path: string) =>
	requests.filter(({ url }) => url === path).map(({ params }) => params.get('parentId'))

beforeEach(() => {
	requests = []
	respond = ({ url }) => (url === '/UserViews' ? userViews : { Items: [] })
	queryClient.clear()
	useJellifyStore.setState({
		server: { url: 'https://a.b', address: 'a.b' },
		user,
		library: undefined,
	})
})

describe('MusicLibraryQueryKey', () => {
	it('uses the library ID when a library is selected', () => {
		expect(MusicLibraryQueryKey('music-a')).toBe('music-a')
	})

	it('uses a stable placeholder when no library is selected', () => {
		expect(MusicLibraryQueryKey(undefined)).toBe(ALL_MUSIC_LIBRARIES)
	})
})

describe('querying without a selected music library', () => {
	it('fetches albums from every library the user can access', async () => {
		respond = () => ({ Items: [{ Id: 'album' }] })

		await expect(fetchAlbums(api, user, undefined, 0, undefined)).resolves.toEqual([
			{ Id: 'album' },
		])

		const { params } = requests[0]
		expect(params.has('parentId')).toBe(false)
		expect(params.getAll('includeItemTypes')).toEqual([BaseItemKind.MusicAlbum])
		expect(params.get('recursive')).toBe('true')
	})

	it('still scopes albums to the selected library', async () => {
		await fetchAlbums(api, user, selectedLibrary, 0, undefined)

		expect(requests[0].params.get('parentId')).toBe('music-a')
	})

	it('keeps the newest albums added across music libraries', async () => {
		respond = ({ url, params }) => {
			if (url === '/UserViews') return userViews
			return params.get('parentId') === 'music-a'
				? [
						{ Id: 'a-new', DateCreated: '2026-11-03T00:00:00Z' },
						{ Id: 'a-old', DateCreated: '2026-01-01T00:00:00Z' },
					]
				: [{ Id: 'b-newest', DateCreated: '2026-11-05T00:00:00Z' }]
		}

		const albums = await fetchRecentlyAdded(api, undefined, 0)

		expect(parentIds('/Items/Latest')).toEqual(['music-a', 'music-b'])
		expect(albums.map(({ Id }) => Id)).toEqual(['b-newest', 'a-new', 'a-old'])
	})

	it('scopes the latest albums to the selected library', async () => {
		respond = () => []

		await fetchRecentlyAdded(api, selectedLibrary, 0)

		expect(parentIds('/Items/Latest')).toEqual(['music-a'])
		expect(parentIds('/UserViews')).toEqual([])
	})

	it('merges the album years of each music library', async () => {
		respond = ({ url, params }) => {
			if (url === '/UserViews') return userViews
			return { Years: params.get('parentId') === 'music-a' ? [2024, 1999] : [2004, 2024] }
		}

		await expect(fetchLibraryYears(api, undefined, user.id)).resolves.toEqual([
			1999, 2004, 2024,
		])

		expect(parentIds('/Items/Filters')).toEqual(['music-a', 'music-b'])
		expect(
			requests.find(({ url }) => url === '/Items/Filters')!.params.getAll('includeItemTypes'),
		).toEqual([BaseItemKind.MusicAlbum])
	})

	it('merges the genres of each music library, skipping other library types', async () => {
		respond = ({ url, params }) => {
			if (url === '/UserViews') return userViews
			return {
				Items:
					params.get('parentId') === 'music-a'
						? [
								{ Id: 'rock', Name: 'Rock' },
								{ Id: 'jazz', Name: 'Jazz' },
							]
						: [
								{ Id: 'ambient', Name: 'Ambient' },
								{ Id: 'rock', Name: 'Rock' },
							],
			}
		}

		const genres = await fetchGenres(api, user, undefined, 0)

		expect(parentIds('/Genres')).toEqual(['music-a', 'music-b'])
		expect(sortGenres(genres).map(({ Id }) => Id)).toEqual(['ambient', 'jazz', 'rock'])
	})

	it('sorts genres from several pages together', () => {
		const pages = [
			[{ Name: 'Metal' }, { Name: 'Rock' }],
			[{ Name: 'ambient' }, { Name: 'Zydeco', SortName: 'zydeco' }],
		]

		expect(sortGenres(pages.flat()).map(({ Name }) => Name)).toEqual([
			'ambient',
			'Metal',
			'Rock',
			'Zydeco',
		])
	})

	it('fetches the genres of the selected library alone', async () => {
		respond = () => ({ Items: [{ Id: 'rock', Name: 'Rock' }] })

		await expect(fetchGenres(api, user, selectedLibrary, 0)).resolves.toEqual([
			{ Id: 'rock', Name: 'Rock' },
		])

		expect(parentIds('/UserViews')).toEqual([])
		expect(parentIds('/Genres')).toEqual(['music-a'])
		const { params } = requests.find(({ url }) => url === '/Genres')!
		expect(params.get('limit')).toBe('400')
		expect(params.get('startIndex')).toBe('0')
		expect(params.get('userId')).toBe('user')
	})
})
