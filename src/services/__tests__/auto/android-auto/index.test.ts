import { beforeAll, beforeEach, describe, expect, it, mock } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { MediaItem, PlayerState, TrackItem } from 'nitro-ui-player'
import {
	AndroidAutoMediaLibraryHelper,
	PlayerQueue,
	TrackPlayer,
	resetNitroPlayerMock,
} from '../../../../../tests/mocks/nitro-ui-player'
import { Platform } from '../../../../../tests/mocks/nitro-ui-core'

type Loader = (argument: string) => Promise<MediaItem[]>
type GetItemsParams = Record<string, unknown>

const FALLBACK_ICON = 'android.resource://com.cosmonautical.jellify.nitro/drawable/ic_notification'

let netInfoListener: (state: { isInternetReachable: boolean | null }) => void = () => {}
mock.module('app-netinfo', () => ({
	default: {
		addEventListener: (listener: typeof netInfoListener) => {
			netInfoListener = listener
			return () => {}
		},
	},
}))

const getItems = mock(async (_params: GetItemsParams): Promise<BaseItemDto[]> => [])
mock.module('@jellyfin/sdk/lib/utils/api/library-api', () => ({
	getLibraryApi: () => ({
		getItems: async (params: GetItemsParams) => ({ data: { Items: await getItems(params) } }),
	}),
}))

const fetchRecentlyAdded = mock(async (..._args: unknown[]): Promise<BaseItemDto[]> => [])
const fetchRecentlyPlayed = mock(async (..._args: unknown[]): Promise<BaseItemDto[]> => [])
mock.module('../../../../api/queries/recents/utils', () => ({
	fetchRecentlyAdded,
	fetchRecentlyPlayed,
}))

const fetchFrequentlyPlayed = mock(async (..._args: unknown[]): Promise<BaseItemDto[]> => [])
mock.module('../../../../api/queries/frequents/utils/frequents', () => ({ fetchFrequentlyPlayed }))

const refreshUserPlaylists = mock(async (): Promise<BaseItemDto[]> => [])
const refreshPlaylistTracks = mock(async (_playlist: BaseItemDto): Promise<BaseItemDto[]> => [])
mock.module('../../../../api/queries/playlist/cache', () => ({
	refreshUserPlaylists,
	refreshPlaylistTracks,
}))

mock.module('../../../../api/queries/image/utils', () => ({
	getItemImageUrl: (
		item: BaseItemDto,
		type: string,
		options: { maxWidth: number; maxHeight: number },
	) =>
		item.ImageTags
			? `img:${item.Id}:${type}:${options.maxWidth}x${options.maxHeight}`
			: undefined,
}))

const downloaded = [{ trackId: 'downloaded' }]
const mapDtosToTracks = mock((items: BaseItemDto[], _downloaded: unknown) =>
	items.map(
		(item) =>
			({
				id: item.Id!,
				title: item.Name ?? '',
				artist: item.AlbumArtist ?? '',
				artwork: item.ImageTags ? `art:${item.Id}` : undefined,
			}) as TrackItem,
	),
)
mock.module('../../../../utils/mapping/item-to-track', () => ({ mapDtosToTracks }))
mock.module('../../../../hooks/downloads/utils', () => ({
	ensureDownloadedTracks: async () => downloaded,
}))

const restoreFromStorage = mock(() => {})
mock.module('../../../player/utils/initialization', () => ({ restoreFromStorage }))

const { default: useJellifyStore } = await import('../../../../stores/auth')
const { useAutoStore } = await import('../../../../stores/auto')
const { AA_PLAYLIST_NAME_PREFIX, refreshAndroidAutoLibrary, registerAndroidAutoService } =
	await import('../../../auto/android-auto')

const server = { url: 'http://jellyfin.test', address: 'jellyfin.test', name: 'Test', version: '' }
const user = { id: 'u1', name: 'demo', accessToken: 'token' }
const library = { musicLibraryId: 'music', musicLibraryName: 'Music', playlistLibraryId: 'pl' }

const audio = (id: string, extra: Partial<BaseItemDto> = {}): BaseItemDto => ({
	Id: id,
	Name: `Song ${id}`,
	AlbumArtist: `Artist ${id}`,
	Type: 'Audio',
	...extra,
})
const album = (id: string, extra: Partial<BaseItemDto> = {}): BaseItemDto => ({
	Id: id,
	Name: `Album ${id}`,
	AlbumArtist: `Artist ${id}`,
	Type: 'MusicAlbum',
	...extra,
})
const artist = (id: string): BaseItemDto => ({ Id: id, Name: `Artist ${id}`, Type: 'MusicArtist' })
const playlist = (id: string): BaseItemDto => ({ Id: id, Name: `Playlist ${id}`, Type: 'Playlist' })

const loader = () => AndroidAutoMediaLibraryHelper.setChildrenLoader.mock.calls[0][0] as Loader
const searcher = () => AndroidAutoMediaLibraryHelper.setSearchHandler.mock.calls[0][0] as Loader

let playlistCount = 0

const existing =
	(...playlists: Array<{ id: string; name: string }>) =>
	() =>
		playlists as never[]

const signIn = () =>
	useJellifyStore.setState({ server, user, library } as Partial<
		ReturnType<typeof useJellifyStore.getState>
	>)

const ROOT = [
	{
		id: 'home',
		title: 'Home',
		isPlayable: false,
		mediaType: 'folder',
		children: [],
		iconUrl: undefined,
		layoutType: 'grid',
	},
	{
		id: 'artists',
		title: 'Artists',
		isPlayable: false,
		mediaType: 'folder',
		children: [],
		iconUrl: undefined,
		layoutType: 'list',
	},
	{
		id: 'albums',
		title: 'Albums',
		isPlayable: false,
		mediaType: 'folder',
		children: [],
		iconUrl: undefined,
		layoutType: 'list',
	},
	{
		id: 'playlists',
		title: 'Playlists',
		isPlayable: false,
		mediaType: 'folder',
		children: [],
		iconUrl: undefined,
		layoutType: 'grid',
	},
]

describe('before registration', () => {
	it('exports the car playlist prefix', () => {
		expect(AA_PLAYLIST_NAME_PREFIX).toBe('jellify-aa:')
	})

	it('does not publish the tree on refresh', () => {
		refreshAndroidAutoLibrary()
		expect(AndroidAutoMediaLibraryHelper.set).not.toHaveBeenCalled()
	})

	it('does nothing off Android', () => {
		Platform.OS = 'ios'
		AndroidAutoMediaLibraryHelper.isAvailable.mockImplementation(() => true)
		registerAndroidAutoService()
		expect(AndroidAutoMediaLibraryHelper.setChildrenLoader).not.toHaveBeenCalled()
	})

	it('does nothing when the media library is unavailable', () => {
		Platform.OS = 'android'
		AndroidAutoMediaLibraryHelper.isAvailable.mockImplementation(() => false)
		registerAndroidAutoService()
		expect(AndroidAutoMediaLibraryHelper.setChildrenLoader).not.toHaveBeenCalled()
	})
})

describe('registration', () => {
	beforeAll(() => {
		resetNitroPlayerMock()
		Platform.OS = 'android'
		AndroidAutoMediaLibraryHelper.isAvailable.mockImplementation(() => true)
		TrackPlayer.isAndroidAutoConnected.mockImplementation(() => true)
		TrackPlayer.getState.mockImplementation(
			async () => ({ currentPlaylistId: 'playing' }) as PlayerState,
		)
		PlayerQueue.getAllPlaylists.mockImplementation(
			existing(
				{ id: 'playing', name: 'jellify-aa:album:1' },
				{ id: 'stale', name: 'jellify-aa:album:2' },
				{ id: 'failing', name: 'jellify-aa:search' },
				{ id: 'mine', name: 'Road trip' },
			),
		)
		PlayerQueue.deletePlaylist.mockImplementation(async (id: unknown) => {
			if (id === 'failing') throw new Error('gone')
		})
		registerAndroidAutoService()
	})

	it('publishes the four-folder root as a grid named Jellify', () => {
		expect(AndroidAutoMediaLibraryHelper.set).toHaveBeenCalledTimes(1)
		expect(AndroidAutoMediaLibraryHelper.set.mock.calls[0][0]).toEqual({
			layoutType: 'grid',
			rootItems: ROOT,
			appName: 'Jellify',
		})
	})

	it('answers folders and searches', () => {
		expect(AndroidAutoMediaLibraryHelper.setChildrenLoader).toHaveBeenCalledTimes(1)
		expect(AndroidAutoMediaLibraryHelper.setSearchHandler).toHaveBeenCalledTimes(1)
	})

	it('restores the last queue only when the car asks for playback', () => {
		expect(restoreFromStorage).not.toHaveBeenCalled()
		const resume = AndroidAutoMediaLibraryHelper.onPlaybackResumption.mock
			.calls[0][0] as () => void
		resume()
		expect(restoreFromStorage).toHaveBeenCalledTimes(1)
	})

	it('tracks the car connection', () => {
		expect(useAutoStore.getState().isConnected).toBe(true)
		const onChange = TrackPlayer.onAndroidAutoConnectionChange.mock.calls[0][0] as (
			connected: boolean,
		) => void
		onChange(false)
		expect(useAutoStore.getState().isConnected).toBe(false)
	})

	it('deletes stale car playlists but keeps the playing one and other playlists', () => {
		expect(PlayerQueue.deletePlaylist.mock.calls.map(([id]) => id)).toEqual([
			'stale',
			'failing',
		])
	})

	it('ignores a second registration', () => {
		registerAndroidAutoService()
		expect(AndroidAutoMediaLibraryHelper.setChildrenLoader).toHaveBeenCalledTimes(1)
		expect(AndroidAutoMediaLibraryHelper.set).toHaveBeenCalledTimes(1)
	})
})

describe('refresh triggers', () => {
	beforeEach(() => {
		AndroidAutoMediaLibraryHelper.set.mockClear()
	})

	it('refreshes when the internet comes back after being lost', () => {
		netInfoListener({ isInternetReachable: true })
		netInfoListener({ isInternetReachable: null })
		expect(AndroidAutoMediaLibraryHelper.set).not.toHaveBeenCalled()

		netInfoListener({ isInternetReachable: false })
		netInfoListener({ isInternetReachable: null })
		expect(AndroidAutoMediaLibraryHelper.set).not.toHaveBeenCalled()

		netInfoListener({ isInternetReachable: true })
		expect(AndroidAutoMediaLibraryHelper.set).toHaveBeenCalledTimes(1)

		netInfoListener({ isInternetReachable: true })
		expect(AndroidAutoMediaLibraryHelper.set).toHaveBeenCalledTimes(1)
	})

	it('refreshes when the user, server or library changes', () => {
		useJellifyStore.setState({ user: { ...user } })
		useJellifyStore.setState({ server: { ...server } })
		useJellifyStore.setState({ library: { ...library } })
		expect(AndroidAutoMediaLibraryHelper.set).toHaveBeenCalledTimes(3)
	})

	it('does not refresh for other store changes', () => {
		useJellifyStore.setState({ migratedToNitroPlayer: true })
		expect(AndroidAutoMediaLibraryHelper.set).not.toHaveBeenCalled()
	})

	it('republishes the same root', () => {
		refreshAndroidAutoLibrary()
		expect(AndroidAutoMediaLibraryHelper.set.mock.calls[0][0]).toEqual({
			layoutType: 'grid',
			rootItems: ROOT,
			appName: 'Jellify',
		})
	})
})

describe('folders', () => {
	beforeEach(() => {
		signIn()
		getItems.mockReset()
		getItems.mockImplementation(async () => [])
		fetchRecentlyAdded.mockReset()
		fetchRecentlyAdded.mockImplementation(async () => [])
		fetchRecentlyPlayed.mockReset()
		fetchFrequentlyPlayed.mockReset()
		refreshUserPlaylists.mockReset()
		refreshPlaylistTracks.mockReset()
		mapDtosToTracks.mockClear()
		PlayerQueue.createPlaylist.mockReset()
		PlayerQueue.createPlaylist.mockImplementation(async () => `pl${++playlistCount}`)
		PlayerQueue.addTracksToPlaylist.mockClear()
		PlayerQueue.deletePlaylist.mockReset()
		PlayerQueue.deletePlaylist.mockImplementation(async () => {})
		PlayerQueue.getAllPlaylists.mockImplementation(() => [])
		TrackPlayer.getState.mockImplementation(
			async () => ({ currentPlaylistId: 'playing' }) as PlayerState,
		)
	})

	it('asks to sign in when there is no user', async () => {
		useJellifyStore.setState({ user: undefined })
		expect(await loader()('home')).toEqual([
			{
				id: 'message:Open Jellify on your phone to sign in',
				title: 'Open Jellify on your phone to sign in',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: FALLBACK_ICON,
			},
		])
		expect(await searcher()('abc')).toEqual([
			expect.objectContaining({ id: 'message:Open Jellify on your phone to sign in' }),
		])
	})

	it('asks to sign in when there is no server', async () => {
		useJellifyStore.setState({ server: undefined })
		expect((await loader()('artists'))[0].id).toBe(
			'message:Open Jellify on your phone to sign in',
		)
	})

	it.each(['artists', 'albums'])('lists %s by letter', async (kind) => {
		const letters = await loader()(kind)
		expect(letters.map((item) => item.title)).toEqual(['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'])
		expect(letters[0]).toEqual({
			id: `${kind}:#`,
			title: '#',
			isPlayable: false,
			mediaType: 'folder',
			children: [],
			iconUrl: undefined,
			layoutType: 'grid',
		})
		expect(letters[26].id).toBe(`${kind}:Z`)
		expect(getItems).not.toHaveBeenCalled()
	})

	it('requests artists by letter', async () => {
		getItems.mockImplementation(async () => [artist('a1')])
		const items = await loader()('artists:A')
		expect(getItems.mock.calls[0][0]).toEqual({
			userId: 'u1',
			enableUserData: true,
			parentId: 'music',
			includeItemTypes: ['MusicArtist'],
			recursive: true,
			sortBy: ['SortName'],
			sortOrder: ['Ascending'],
			enableImages: true,
			startIndex: 0,
			limit: 201,
			nameStartsWith: 'A',
		})
		expect(items).toEqual([
			{
				id: 'artist:a1',
				title: 'Artist a1',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: FALLBACK_ICON,
				subtitle: undefined,
				layoutType: 'grid',
				groupTitle: undefined,
			},
		])
	})

	it('requests names before A for #', async () => {
		await loader()('artists:#')
		expect(getItems.mock.calls[0][0]).toMatchObject({ nameLessThan: 'A' })
		expect(getItems.mock.calls[0][0]).not.toHaveProperty('nameStartsWith')
	})

	it('requests albums by letter without a sort order', async () => {
		getItems.mockImplementation(async () => [album('b1', { ImageTags: { Primary: 't' } })])
		const items = await loader()('albums:#')
		expect(getItems.mock.calls[0][0]).toEqual({
			userId: 'u1',
			enableUserData: true,
			parentId: 'music',
			includeItemTypes: ['MusicAlbum'],
			recursive: true,
			sortBy: ['SortName'],
			startIndex: 0,
			limit: 201,
			nameLessThan: 'A',
		})
		expect(items).toEqual([
			{
				id: 'album:b1',
				title: 'Album b1',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: 'img:b1:Primary:300x300',
				subtitle: 'Artist b1',
				layoutType: 'list',
				groupTitle: undefined,
			},
		])
	})

	it('pages long lists at 200 with a More folder', async () => {
		getItems.mockImplementation(async () =>
			Array.from({ length: 201 }, (_, index) => album(`b${index}`)),
		)
		const firstPage = await loader()('albums:B')
		expect(firstPage).toHaveLength(201)
		expect(firstPage[199].id).toBe('album:b199')
		expect(firstPage[200]).toEqual({
			id: 'albums:B@200',
			title: 'More…',
			isPlayable: false,
			mediaType: 'folder',
			children: [],
			iconUrl: FALLBACK_ICON,
		})

		const secondPage = await loader()('albums:B@200')
		expect(getItems.mock.calls[1][0]).toMatchObject({
			startIndex: 200,
			limit: 201,
			nameStartsWith: 'B',
		})
		expect(secondPage[200].id).toBe('albums:B@400')
	})

	it('keeps exactly 200 items without a More folder', async () => {
		getItems.mockImplementation(async () =>
			Array.from({ length: 200 }, (_, index) => artist(`a${index}`)),
		)
		const items = await loader()('artists:C')
		expect(items).toHaveLength(200)
		expect(items.some((item) => item.title === 'More…')).toBe(false)
	})

	it('treats a bad offset as the first page', async () => {
		await loader()('artists:D@x')
		expect(getItems.mock.calls[0][0]).toMatchObject({ startIndex: 0, nameStartsWith: 'D' })
	})

	it('requests an artist’s albums newest first', async () => {
		getItems.mockImplementation(async () => [album('b1')])
		const items = await loader()('artist:a1@200')
		expect(getItems.mock.calls[0][0]).toEqual({
			userId: 'u1',
			enableUserData: true,
			parentId: 'music',
			includeItemTypes: ['MusicAlbum'],
			recursive: true,
			albumArtistIds: ['a1'],
			sortBy: ['PremiereDate', 'SortName'],
			sortOrder: ['Descending'],
			startIndex: 200,
			limit: 201,
		})
		expect(items[0]).toMatchObject({
			id: 'album:b1',
			subtitle: 'Artist b1',
			layoutType: 'list',
		})
	})

	it('pages playlists on the client', async () => {
		refreshUserPlaylists.mockImplementation(async () =>
			Array.from({ length: 450 }, (_, index) => playlist(`p${index}`)),
		)
		const items = await loader()('playlists@200')
		expect(items).toHaveLength(201)
		expect(items[0]).toEqual({
			id: 'playlist:p200',
			title: 'Playlist p200',
			isPlayable: false,
			mediaType: 'folder',
			children: [],
			iconUrl: FALLBACK_ICON,
			subtitle: undefined,
			layoutType: 'list',
			groupTitle: undefined,
		})
		expect(items[200]).toMatchObject({ id: 'playlists@400', title: 'More…' })
		expect((await loader()('playlists@400')).map((item) => item.id)).toEqual(
			Array.from({ length: 50 }, (_, index) => `playlist:p${400 + index}`),
		)
	})

	it('builds Home from quick picks and recently added albums', async () => {
		getItems.mockImplementation(async (params) => {
			if (params.isFavorite) return [album('fav-album'), audio('fav', { ImageTags: {} })]
			if ((params.sortBy as string[])[0] === 'DatePlayed') throw new Error('offline')
			return [audio('top', { ImageTags: { Primary: 't' } })]
		})
		fetchRecentlyAdded.mockImplementation(async () => [
			album('new1', { ImageTags: { Primary: 't' } }),
			audio('loose'),
			album('new2'),
		])
		const items = await loader()('home')

		expect(fetchRecentlyAdded.mock.calls[0]).toEqual([expect.anything(), library, 0])
		const pick = { userId: 'u1', enableUserData: true, parentId: 'music' }
		expect(getItems.mock.calls.map(([params]) => params)).toEqual([
			{
				...pick,
				includeItemTypes: ['Audio'],
				recursive: true,
				limit: 1,
				sortBy: ['DatePlayed'],
				sortOrder: ['Descending'],
			},
			{
				...pick,
				includeItemTypes: ['Audio'],
				recursive: true,
				limit: 1,
				sortBy: ['PlayCount'],
				sortOrder: ['Descending'],
			},
			{ ...pick, includeItemTypes: ['Audio'], recursive: true, limit: 1, isFavorite: true },
		])
		expect(items).toEqual([
			{
				id: 'picks:recents',
				title: 'Play it again',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: FALLBACK_ICON,
				groupTitle: 'Quick picks',
			},
			{
				id: 'picks:frequents',
				title: 'On Repeat',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: 'img:top:Primary:300x300',
				groupTitle: 'Quick picks',
			},
			{
				id: 'picks:favorites',
				title: 'Favorites',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: 'img:fav:Primary:300x300',
				groupTitle: 'Quick picks',
			},
			{
				id: 'album:new1',
				title: 'Album new1',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: 'img:new1:Primary:300x300',
				subtitle: 'Artist new1',
				layoutType: 'list',
				groupTitle: 'Recently added',
			},
			expect.objectContaining({ id: 'album:new2', groupTitle: 'Recently added' }),
		])
	})

	it('still shows the quick picks when recently added fails', async () => {
		fetchRecentlyAdded.mockImplementation(async () => {
			throw new Error('offline')
		})
		expect((await loader()('home')).map((item) => item.id)).toEqual([
			'picks:recents',
			'picks:frequents',
			'picks:favorites',
		])
	})

	it('plays an album from a car playlist', async () => {
		getItems.mockImplementation(async () => [
			audio('t1', { ImageTags: { Primary: 't' } }),
			{ Id: 'video', Type: 'Video' },
			audio('t2'),
		])
		PlayerQueue.createPlaylist.mockImplementation(async () => 'new')
		const items = await loader()('album:b1')

		expect(getItems.mock.calls[0][0]).toEqual({
			userId: 'u1',
			enableUserData: true,
			parentId: 'b1',
			includeItemTypes: ['Audio'],
			sortBy: ['ParentIndexNumber', 'IndexNumber', 'SortName'],
			fields: ['MediaSources', 'ParentId', 'Path'],
		})
		expect(mapDtosToTracks.mock.calls[0][0].map((item) => item.Id)).toEqual(['t1', 't2'])
		expect(mapDtosToTracks.mock.calls[0][1]).toBe(downloaded)
		expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('jellify-aa:album:b1')
		expect(PlayerQueue.addTracksToPlaylist.mock.calls[0][0]).toBe('new')
		expect(items).toEqual([
			{
				id: 'new:t1',
				title: 'Song t1',
				subtitle: 'Artist t1',
				iconUrl: 'art:t1',
				isPlayable: true,
				mediaType: 'audio',
			},
			{
				id: 'new:t2',
				title: 'Song t2',
				subtitle: 'Artist t2',
				iconUrl: undefined,
				isPlayable: true,
				mediaType: 'audio',
			},
		])
	})

	it('replaces the previous copy of a list unless it is playing', async () => {
		getItems.mockImplementation(async () => [audio('t1')])
		PlayerQueue.getAllPlaylists.mockImplementation(
			existing(
				{ id: 'playing', name: 'jellify-aa:album:b1' },
				{ id: 'old', name: 'jellify-aa:album:b1' },
				{ id: 'other', name: 'jellify-aa:album:b2' },
			),
		)
		await loader()('album:b1')
		expect(PlayerQueue.deletePlaylist.mock.calls.map(([id]) => id)).toEqual(['old'])
	})

	it('keeps a repeated track playable at the tapped position', async () => {
		refreshPlaylistTracks.mockImplementation(async () => [
			audio('t1'),
			audio('t2'),
			audio('t1'),
			audio('t1'),
		])
		PlayerQueue.createPlaylist.mockImplementation(async () => 'car')
		const items = await loader()('playlist:p1')
		expect(refreshPlaylistTracks.mock.calls[0][0]).toEqual({ Id: 'p1' })
		expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('jellify-aa:playlist:p1')
		expect(items.map((item) => item.id)).toEqual(['car:t1', 'car:t2', 'car:t1#2', 'car:t1#3'])
	})

	it('shows Nothing here yet for a list without songs', async () => {
		getItems.mockImplementation(async () => [album('b1')])
		expect(await loader()('album:empty')).toEqual([
			{
				id: 'message:Nothing here yet',
				title: 'Nothing here yet',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: FALLBACK_ICON,
			},
		])
		expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
	})

	it('plays the quick picks', async () => {
		fetchRecentlyPlayed.mockImplementation(async () => [audio('r1'), album('r-album')])
		fetchFrequentlyPlayed.mockImplementation(async () => [audio('f1')])
		getItems.mockImplementation(async () => [audio('s1')])

		expect((await loader()('picks:recents')).map((item) => item.title)).toEqual(['Song r1'])
		expect(fetchRecentlyPlayed.mock.calls[0]).toEqual([expect.anything(), user, library, 0])
		expect(PlayerQueue.createPlaylist).toHaveBeenLastCalledWith('jellify-aa:picks:recents')

		expect((await loader()('picks:frequents')).map((item) => item.title)).toEqual(['Song f1'])
		expect(fetchFrequentlyPlayed.mock.calls[0]).toEqual([expect.anything(), library, 0])

		expect((await loader()('picks:favorites')).map((item) => item.title)).toEqual(['Song s1'])
		expect(getItems.mock.calls[0][0]).toEqual({
			userId: 'u1',
			enableUserData: true,
			parentId: 'music',
			includeItemTypes: ['Audio'],
			recursive: true,
			isFavorite: true,
			sortBy: ['SortName'],
			limit: 500,
			fields: ['MediaSources', 'ParentId', 'Path'],
		})
	})

	it.each(['message:Nothing here yet', 'unknown', 'unknown:1'])(
		'opens %s to an empty list',
		async (id) => {
			expect(await loader()(id)).toEqual([])
		},
	)
})

describe('search', () => {
	beforeEach(() => {
		signIn()
		getItems.mockReset()
		mapDtosToTracks.mockClear()
		PlayerQueue.createPlaylist.mockReset()
		PlayerQueue.createPlaylist.mockImplementation(async () => 'found')
		PlayerQueue.getAllPlaylists.mockImplementation(() => [])
	})

	it('lists songs, playlists, artists and albums', async () => {
		getItems.mockImplementation(async (params) => {
			const [type] = params.includeItemTypes as string[]
			if (type === 'Audio') return [album('b1'), audio('t1'), audio('t2')]
			if (type === 'MusicArtist') return [artist('a1')]
			return [playlist('p1')]
		})
		const items = await searcher()('road')

		expect(getItems.mock.calls.map(([params]) => params)).toEqual([
			{
				userId: 'u1',
				enableUserData: true,
				parentId: 'music',
				searchTerm: 'road',
				recursive: true,
				includeItemTypes: ['Audio', 'MusicAlbum'],
				limit: 40,
				fields: ['MediaSources', 'ParentId', 'Path'],
			},
			{
				userId: 'u1',
				enableUserData: true,
				parentId: 'music',
				searchTerm: 'road',
				recursive: true,
				includeItemTypes: ['MusicArtist'],
				limit: 10,
			},
			{
				userId: 'u1',
				enableUserData: true,
				searchTerm: 'road',
				recursive: true,
				includeItemTypes: ['Playlist'],
				limit: 10,
			},
		])
		expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('jellify-aa:search')
		expect(items).toEqual([
			{
				id: 'found:t1',
				title: 'Song t1',
				subtitle: 'Artist t1',
				iconUrl: undefined,
				isPlayable: true,
				mediaType: 'audio',
				groupTitle: 'Songs',
			},
			expect.objectContaining({ id: 'found:t2', groupTitle: 'Songs' }),
			expect.objectContaining({
				id: 'playlist:p1',
				layoutType: 'list',
				groupTitle: 'Playlists',
			}),
			expect.objectContaining({ id: 'artist:a1', layoutType: 'grid', groupTitle: 'Artists' }),
			expect.objectContaining({
				id: 'album:b1',
				subtitle: 'Artist b1',
				groupTitle: 'Albums',
			}),
		])
	})

	it('skips songs and the car playlist when no song matches', async () => {
		getItems.mockImplementation(async (params) =>
			(params.includeItemTypes as string[])[0] === 'Audio' ? [album('b1')] : [],
		)
		expect((await searcher()('road')).map((item) => item.id)).toEqual(['album:b1'])
		expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
	})
})

describe('errors', () => {
	const warn = console.warn

	beforeEach(() => {
		signIn()
		getItems.mockReset()
		console.warn = mock(() => {})
	})

	it('asks to sign in again on 401', async () => {
		const error = { response: { status: 401 } }
		getItems.mockImplementation(async () => {
			throw error
		})
		expect(await loader()('artists:A')).toEqual([
			{
				id: 'message:Sign in again in Jellify on your phone',
				title: 'Sign in again in Jellify on your phone',
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: FALLBACK_ICON,
			},
		])
		expect(console.warn).toHaveBeenCalledWith('Android Auto: request failed', error)
		console.warn = warn
	})

	it('offers a retry row that reloads the folder from its first page', async () => {
		getItems.mockImplementation(async () => {
			throw new Error('offline')
		})
		expect(await loader()('albums:B@200')).toEqual([
			{
				id: 'retry:albums:B@200',
				title: "Couldn't reach your Jellyfin server",
				isPlayable: false,
				mediaType: 'folder',
				children: [],
				iconUrl: FALLBACK_ICON,
				subtitle: 'Tap to try again',
			},
		])

		getItems.mockImplementation(async () => [album('b1')])
		expect((await loader()('retry:albums:B@200'))[0].id).toBe('album:b1')
		expect(getItems.mock.calls[1][0]).toMatchObject({ startIndex: 0, nameStartsWith: 'B' })
		console.warn = warn
	})

	it('offers a retry row for a failed search', async () => {
		getItems.mockImplementation(async () => {
			throw new Error('offline')
		})
		expect((await searcher()('road'))[0]).toMatchObject({
			id: 'retry:road',
			subtitle: 'Tap to try again',
		})
		console.warn = warn
	})
})
