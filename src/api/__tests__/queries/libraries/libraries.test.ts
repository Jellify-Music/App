import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import axios from 'axios'
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../../../info')
const { fetchMusicLibraries, fetchPlaylistLibrary } =
	await import('../../../queries/libraries/utils')
const { fetchMusicLibraryIds } = await import('../../../queries/libraries/utils/music-libraries')
const {
	ALL_MUSIC_LIBRARIES,
	LibraryQueryKeys,
	LibrariesQueryKey,
	PlaylistLibraryQueryKey,
	MusicLibraryQueryKey,
} = await import('../../../queries/libraries/keys')
const { LibrariesQuery, PlaylistLibraryQuery } = await import('../../../queries/libraries/queries')
const { ApiNotAvailableError, UserNotAvailableError } = await import('../../../../types/errors')
const { queryClient } = await import('../../../client')
const { default: AXIOS_INSTANCE } = await import('../../../../configs/networking/axios.config')
const { default: useJellifyStore } = await import('../../../../stores/auth')

type Request = { url: string; params: URLSearchParams }

let requests: Request[] = []
let respond: (request: Request) => unknown = () => ({})
let fail: Error | undefined

const instance = axios.create({
	adapter: async (config) => {
		const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
		requests.push({ url: url.pathname, params: url.searchParams })
		if (fail) throw fail
		return {
			data: respond({ url: url.pathname, params: url.searchParams }),
			status: 200,
			statusText: 'OK',
			headers: {},
			config,
		}
	},
})

AXIOS_INSTANCE.defaults.adapter = instance.defaults.adapter

const api = JellyfinInfo.createApi('https://a.b', 'tok', instance)
const user = { id: 'user-1', name: 'n', accessToken: 'tok' }

const views = {
	Items: [
		{ Id: 'music-a', CollectionType: CollectionType.Music },
		{ Id: 'movies', CollectionType: CollectionType.Movies },
		{ Id: 'playlists', CollectionType: CollectionType.Playlists },
		{ Id: 'music-b', CollectionType: CollectionType.Music },
	],
}

beforeEach(() => {
	requests = []
	respond = () => ({})
	fail = undefined
	queryClient.clear()
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
})

describe('library query keys', () => {
	it('uses the persisted numeric enum values', () => {
		expect(LibraryQueryKeys.Libraries).toBe(0)
		expect(LibraryQueryKeys.PlaylistLibrary).toBe(1)
		expect(LibrariesQueryKey(api, user)).toEqual([0, 'https://a.b', 'user-1'])
		expect(PlaylistLibraryQueryKey(undefined, undefined)).toEqual([1, undefined, undefined])
	})

	it('MusicLibraryQueryKey uses the library id, else a stable placeholder', () => {
		expect(MusicLibraryQueryKey('music-a')).toBe('music-a')
		expect(MusicLibraryQueryKey(undefined)).toBe(ALL_MUSIC_LIBRARIES)
		expect(ALL_MUSIC_LIBRARIES).toBe('ALL_MUSIC_LIBRARIES')
	})
})

describe('fetchMusicLibraries', () => {
	it('returns only music libraries', async () => {
		respond = () => views
		await expect(fetchMusicLibraries(api, user)).resolves.toEqual([
			views.Items[0],
			views.Items[3],
		])
		expect(requests).toHaveLength(1)
		expect(requests[0].url).toBe('/UserViews')
		expect(requests[0].params.get('userId')).toBe('user-1')
	})

	it('returns no libraries when the server sends none', async () => {
		await expect(fetchMusicLibraries(api, user)).resolves.toEqual([])
	})

	it('requires an API client and a user', async () => {
		await expect(fetchMusicLibraries(undefined, user)).rejects.toBeInstanceOf(
			ApiNotAvailableError,
		)
		await expect(fetchMusicLibraries(api, undefined)).rejects.toBeInstanceOf(
			UserNotAvailableError,
		)
		expect(requests).toHaveLength(0)
	})

	it('reports a failed request and rethrows it', async () => {
		const logged = spyOn(console, 'error').mockImplementation(() => {})
		fail = new Error('Network Error')
		await expect(fetchMusicLibraries(api, user)).rejects.toThrow('Network Error')
		expect(logged).toHaveBeenCalledWith(
			'Captured Error [Library Fetch]:',
			'Failed to fetch music libraries',
			fail,
		)
		logged.mockRestore()
	})

	it("doesn't report a cancelled request", async () => {
		const logged = spyOn(console, 'error').mockImplementation(() => {})
		const controller = new AbortController()
		controller.abort()
		fail = new Error('canceled')
		await expect(fetchMusicLibraries(api, user, controller.signal)).rejects.toThrow('canceled')
		expect(logged).not.toHaveBeenCalled()
		logged.mockRestore()
	})
})

describe('fetchPlaylistLibrary', () => {
	it('returns the playlists library from an unfiltered items request', async () => {
		respond = () => views
		await expect(fetchPlaylistLibrary(api, user)).resolves.toEqual(views.Items[2])
		expect(requests[0].url).toBe('/Items')
		expect([...requests[0].params.keys()]).toEqual(['userId'])
	})

	it('returns undefined without a playlists library and enforces guards', async () => {
		await expect(fetchPlaylistLibrary(api, user)).resolves.toBeUndefined()
		await expect(fetchPlaylistLibrary(undefined, user)).rejects.toBeInstanceOf(
			ApiNotAvailableError,
		)
		await expect(fetchPlaylistLibrary(api, undefined)).rejects.toBeInstanceOf(
			UserNotAvailableError,
		)
	})
})

describe('library queries', () => {
	it('are disabled without an api and user, enabled with them', () => {
		expect(LibrariesQuery().enabled).toBe(false)
		expect(PlaylistLibraryQuery().enabled).toBe(false)
		useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })
		expect(LibrariesQuery().enabled).toBe(true)
		expect(LibrariesQuery().staleTime).toBe(0)
		expect(PlaylistLibraryQuery().staleTime).toBe(Infinity)
		expect(LibrariesQuery().queryKey).toEqual([0, 'https://a.b', 'user-1'])
	})
})

describe('fetchMusicLibraryIds', () => {
	it('returns the selected library without a request', async () => {
		await expect(fetchMusicLibraryIds({ musicLibraryId: 'lib' } as never)).resolves.toEqual([
			'lib',
		])
		expect(requests).toHaveLength(0)
	})

	it('returns no ids without a user', async () => {
		await expect(fetchMusicLibraryIds(undefined)).resolves.toEqual([])
		expect(requests).toHaveLength(0)
	})

	it('fans out to every music library and reuses the cache', async () => {
		useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })
		respond = () => views
		const ids = await fetchMusicLibraryIds(undefined)
		expect(ids).toEqual(['music-a', 'music-b'])
		expect(requests).toHaveLength(1)
		await fetchMusicLibraryIds(undefined)
		expect(requests).toHaveLength(1)
	})
})
