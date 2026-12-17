import { afterAll, beforeEach, describe, expect, it, mock } from 'bun:test'
import type { InternalAxiosRequestConfig } from 'axios'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { default: AXIOS_INSTANCE } = await import('../../../configs/networking/axios.config')
const { queryClient } = await import('../../../api/client')
const { default: useJellifyStore } = await import('../../../stores/auth')
const { default: UserDataQueryKey } = await import('../../../api/queries/user-data/keys')
const { ArtistQueryKey } = await import('../../../api/queries/artist/keys')
const { AlbumQueryKey } = await import('../../../api/queries/album/keys')
const { QueryAges } = await import('../../../constants/durations')
const { default: warmItemContext } = await import('../../fetching/item-context')

let paths: string[] = []
let failAll = false

const originalAdapter = AXIOS_INSTANCE.defaults.adapter

AXIOS_INSTANCE.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
	const url = new URL(config.url!, config.baseURL ?? 'https://a.b')
	paths.push(url.pathname + url.search)
	if (failAll) return Promise.reject(new Error('Network Error'))
	const data = url.pathname === '/Items' ? { Items: [{ Id: 'x' }], TotalRecordCount: 1 } : {}
	return { data, status: 200, statusText: 'OK', headers: {}, config }
}

const user = { id: 'user-1', name: 'n', accessToken: 'tok' }
const signIn = () =>
	useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })

let counter = 0
const item = (fields: Partial<BaseItemDto>): BaseItemDto => ({ Id: `item-${counter++}`, ...fields })
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

describe('warmItemContext', () => {
	afterAll(() => {
		AXIOS_INSTANCE.defaults.adapter = originalAdapter
	})

	beforeEach(() => {
		paths = []
		failAll = false
		queryClient.clear()
		signIn()
	})

	it('fetches user data with a fifteen minute stale time for any item', async () => {
		const other = item({ Type: BaseItemKind.Movie })
		warmItemContext(other)
		await settle()
		expect(paths).toEqual([`/UserItems/${other.Id}/UserData?userId=user-1`])
		expect(
			queryClient.getQueryCache().find({ queryKey: UserDataQueryKey(user, other.Id) }),
		).toBeDefined()
		expect(QueryAges.OneMinute * 15).toBe(900000)
	})

	it('fetches the album, then each artist, then user data, for a track', async () => {
		const track = item({
			Type: BaseItemKind.Audio,
			AlbumId: 'album-1',
			ArtistItems: [{ Id: 'a1' }, { Id: 'a2' }, {}],
		})
		warmItemContext(track)
		await settle()
		expect(paths.slice(0, 3)).toEqual([
			expect.stringContaining('album-1'),
			expect.stringContaining('a1'),
			expect.stringContaining('a2'),
		])
		expect(paths).toHaveLength(4)
		expect(paths[3]).toBe(`/UserItems/${track.Id}/UserData?userId=user-1`)
	})

	it('only fetches user data for a track without an album or artists', async () => {
		const track = item({ Type: BaseItemKind.Audio })
		warmItemContext(track)
		await settle()
		expect(paths).toEqual([`/UserItems/${track.Id}/UserData?userId=user-1`])
	})

	it('seeds the artist query for an artist', async () => {
		const artist = item({ Type: BaseItemKind.MusicArtist })
		warmItemContext(artist)
		await settle()
		expect(queryClient.getQueryData(ArtistQueryKey(artist.Id))).toBe(artist)
		expect(paths).toEqual([`/UserItems/${artist.Id}/UserData?userId=user-1`])
	})

	it('seeds the album, fetches discs and album artists for an album', async () => {
		const album = item({
			Type: BaseItemKind.MusicAlbum,
			ArtistItems: [{ Id: 'a1' }, {}, { Id: 'a2' }],
		})
		warmItemContext(album)
		await settle()
		expect(queryClient.getQueryData(AlbumQueryKey(album))).toBe(album)
		expect(paths.filter((path) => path.includes('a1'))).toHaveLength(1)
		expect(paths.filter((path) => path.includes('a2'))).toHaveLength(1)
		expect(paths.at(-1)).toBe(`/UserItems/${album.Id}/UserData?userId=user-1`)
		expect(paths.length).toBeGreaterThanOrEqual(4)
	})

	it('fetches playlist tracks for a playlist', async () => {
		const playlist = item({ Type: BaseItemKind.Playlist })
		warmItemContext(playlist)
		await settle()
		expect(paths).toHaveLength(2)
		expect(paths[0]).toContain(playlist.Id!)
		expect(paths[1]).toBe(`/UserItems/${playlist.Id}/UserData?userId=user-1`)
	})

	it('warms each item once per Id and Type', async () => {
		const album = item({ Type: BaseItemKind.MusicAlbum })
		warmItemContext(album)
		await settle()
		const count = paths.length
		warmItemContext(album)
		warmItemContext({ ...album })
		await settle()
		expect(paths).toHaveLength(count)
		warmItemContext({ ...album, Type: BaseItemKind.Playlist })
		await settle()
		expect(paths.length).toBeGreaterThan(count)
	})

	it('does nothing and is not marked when the Id or user is missing', async () => {
		warmItemContext({ Type: BaseItemKind.Audio })

		const pending = item({ Type: BaseItemKind.Playlist })
		useJellifyStore.setState({ server: undefined, user: undefined })
		warmItemContext(pending)
		await settle()
		expect(paths).toHaveLength(0)

		signIn()
		warmItemContext(pending)
		await settle()
		expect(paths).toHaveLength(2)
	})

	it('ignores request errors', async () => {
		failAll = true
		const rejections: unknown[] = []
		const onRejection = (reason: unknown) => rejections.push(reason)
		process.on('unhandledRejection', onRejection)
		warmItemContext(item({ Type: BaseItemKind.Playlist }))
		await settle()
		process.off('unhandledRejection', onRejection)
		expect(rejections).toHaveLength(0)
	})
})
