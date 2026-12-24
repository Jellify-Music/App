import { beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type {
	CarPlayImageRow,
	CarPlayListTemplate,
	CarPlayTemplate,
	DownloadedTrack,
	PlayerState,
	TrackItem,
} from 'nitro-ui-player'
import {
	CarPlayHelper,
	DownloadManager,
	PlayerQueue,
	TrackPlayer,
} from '../../../../../tests/mocks/nitro-ui-player'
import { Platform } from '../../../../../tests/mocks/nitro-ui-core'

type NetInfoListener = (state: { isInternetReachable: boolean | null }) => void

const addEventListener = mock((_listener: NetInfoListener) => () => {})
mock.module('app-netinfo', () => ({ default: { addEventListener } }))

const mockGetItems = mock(async (_params: Record<string, unknown>) => ({
	data: { Items: [] as BaseItemDto[] },
}))
const sdkApi = await import('@jellyfin/sdk/lib/utils/api')
mock.module('@jellyfin/sdk/lib/utils/api', () => ({
	...sdkApi,
	getLibraryApi: () => ({ getItems: mockGetItems }),
}))

const audioUrl = await import('../../../../utils/mapping/item-to-audio-api-url')
mock.module('../../../../utils/mapping/item-to-audio-api-url', () => ({
	...audioUrl,
	default: (item: { Id: string }) => `https://server/Audio/${item.Id}/universal`,
}))

const getApi = mock((): object | undefined => undefined)
const getLibrary = mock((): { musicLibraryId: string } | undefined => undefined)
const getUser = mock((): { id: string } | undefined => undefined)
const authUtils = await import('../../../../stores/auth/utils')
mock.module('../../../../stores/auth/utils', () => ({
	...authUtils,
	getApi,
	getLibrary,
	getUser,
}))

const refreshUserPlaylists = mock(async (): Promise<BaseItemDto[]> => [])
const refreshPlaylistTracks = mock(async (_playlist: BaseItemDto): Promise<BaseItemDto[]> => [])
mock.module('../../../../api/queries/playlist/cache', () => ({
	refreshUserPlaylists,
	refreshPlaylistTracks,
}))

const fetchRecentlyAdded = mock(async (..._args: unknown[]): Promise<BaseItemDto[]> => [])
const fetchRecentlyPlayed = mock(async (..._args: unknown[]): Promise<BaseItemDto[]> => [])
mock.module('../../../../api/queries/recents/utils', () => ({
	fetchRecentlyAdded,
	fetchRecentlyPlayed,
}))

const fetchFrequentlyPlayed = mock(async (..._args: unknown[]): Promise<BaseItemDto[]> => [])
mock.module('../../../../api/queries/frequents/utils/frequents', () => ({ fetchFrequentlyPlayed }))

mock.module('../../../../hooks/downloads/utils', () => ({
	ensureDownloadedTracks: async () => [],
}))

mock.module('../../../../utils/mapping/item-to-track', () => ({
	mapDtosToTracks: (items: { Id: string; Name: string }[]) =>
		items.map((item) => ({
			id: item.Id,
			title: item.Name,
			artist: 'Artist',
			album: 'Album',
			artwork: `https://art/${item.Id}`,
			url: 'https://stream',
			duration: 0,
		})),
}))

CarPlayHelper.isAvailable.mockImplementation(() => true)
PlayerQueue.createPlaylist.mockImplementation(async () => 'car')

const { default: i18n } = await import('../../../../i18n')
const { default: sk } = await import('../../../../i18n/locales/sk.json')
const { registerCarPlayService } = await import('../../../auto/carplay')
const { default: useJellifyStore } = await import('../../../../stores/auth')

const songs = (prefix: string, count: number) =>
	Array.from({ length: count }, (_, i) => ({
		Id: `${prefix}${i}`,
		Name: `Song ${i}`,
		Type: 'Audio',
	})) as BaseItemDto[]

const loader = () =>
	CarPlayHelper.setTemplateLoader.mock.calls[0]![0] as (id: string) => Promise<CarPlayTemplate>

const rowTitles = (template: CarPlayTemplate) =>
	(template as CarPlayListTemplate).sections!.flatMap((section) =>
		section.items.map((item) => item.title),
	)

const playlists = (...list: Array<{ id: string; name: string }>) => list as never[]
const playing = (currentPlaylistId: string) => ({ currentPlaylistId }) as PlayerState

describe('CarPlay service', () => {
	let onNetworkChange: NetInfoListener

	beforeAll(() => {
		Platform.OS = 'ios'
		// Left over from an earlier session: one stale, one still playing, one not ours
		PlayerQueue.getAllPlaylists.mockReturnValueOnce(
			playlists(
				{ id: 'stale', name: 'jellify-aa:album:old' },
				{ id: 'playing', name: 'jellify-aa:album:current' },
				{ id: 'mine', name: 'Road trip' },
			),
		)
		TrackPlayer.getState.mockResolvedValueOnce(playing('playing'))
		registerCarPlayService()
		onNetworkChange = addEventListener.mock.calls.at(-1)![0]
	})

	beforeEach(() => mockGetItems.mockResolvedValue({ data: { Items: [] } }))

	test('deletes car playlists from earlier sessions except the playing one', async () => {
		await new Promise(setImmediate)
		expect(PlayerQueue.deletePlaylist).toHaveBeenCalledWith('stale')
		expect(PlayerQueue.deletePlaylist).not.toHaveBeenCalledWith('playing')
		expect(PlayerQueue.deletePlaylist).not.toHaveBeenCalledWith('mine')
	})

	test('registering again is a no-op', () => {
		registerCarPlayService()
		expect(CarPlayHelper.set).toHaveBeenCalledTimes(1)
		expect(CarPlayHelper.setTemplateLoader).toHaveBeenCalledTimes(1)
	})

	test('sets four lazy tabs with Now Playing', () => {
		const root = CarPlayHelper.set.mock.calls[0]![0] as {
			templates: CarPlayTemplate[]
			nowPlaying: unknown
		}
		expect(root.templates.map((t) => [t.id, t.type, t.lazy])).toEqual([
			['home', 'list', true],
			['artists', 'list', true],
			['albums', 'list', true],
			['playlists', 'list', true],
		])
		expect(root.nowPlaying).toEqual({ upNextTitle: 'Queue', albumArtist: true })
	})

	test('publishes the tabs again when the language changes', async () => {
		await i18n.changeLanguage('sk')
		const root = CarPlayHelper.set.mock.calls.at(-1)![0] as { templates: CarPlayListTemplate[] }
		await i18n.changeLanguage('en')
		expect(root.templates[0]!.title).toBe(sk.navigation.home)
	})

	test('asks to sign in on the phone while signed out', async () => {
		getApi.mockReturnValue(undefined)
		expect(rowTitles(await loader()('home'))).toEqual(['Open Jellify on your phone to sign in'])
	})

	describe('signed in', () => {
		beforeEach(() => {
			getApi.mockReturnValue({})
			getUser.mockReturnValue({ id: 'user' })
			getLibrary.mockReturnValue({ musicLibraryId: 'music' })
		})

		test('shows Home as artwork grids of songs and albums', async () => {
			fetchRecentlyPlayed.mockResolvedValueOnce(songs('r', 20))
			fetchFrequentlyPlayed.mockResolvedValueOnce(songs('f', 3))
			fetchRecentlyAdded.mockResolvedValueOnce([
				{ Id: 'a1', Name: 'Abbey Road', AlbumArtist: 'The Beatles', Type: 'MusicAlbum' },
			])
			const home = (await loader()('home')) as CarPlayListTemplate
			const [tiles, library] = home.sections!
			const [recents, frequents, added] = tiles!.items as CarPlayImageRow[]
			expect(tiles!.items.map((row) => [row.id, row.title])).toEqual([
				['picks:recents', 'Play it again'],
				['picks:frequents', 'On Repeat'],
				['added', 'Recently added'],
			])
			expect(recents!.multipleLines).toBe(true)
			expect(recents!.elements).toHaveLength(8)
			expect(recents!.elements[2]).toMatchObject({
				title: 'Song 2',
				subtitle: 'Artist',
				image: 'https://art/r2',
				playlistId: 'car',
				trackId: 'r2',
			})
			expect(frequents!.elements).toHaveLength(3)
			expect(added!.elements[0]).toMatchObject({
				title: 'Abbey Road',
				subtitle: 'The Beatles',
				template: { type: 'list', id: 'album:a1', lazy: true },
			})
			expect(library).toMatchObject({ header: 'Your library' })
			expect(rowTitles({ ...home, sections: [library!] })).toEqual(['Favorites'])
		})

		test('keeps Favorites and Downloads on Home without a connection', async () => {
			fetchRecentlyPlayed.mockRejectedValueOnce(new Error('offline'))
			fetchFrequentlyPlayed.mockRejectedValueOnce(new Error('offline'))
			fetchRecentlyAdded.mockRejectedValueOnce(new Error('offline'))
			DownloadManager.getAllDownloadedTracks.mockResolvedValueOnce([{}])
			expect(rowTitles(await loader()('home'))).toEqual([
				"Couldn't reach your Jellyfin server",
				'Favorites',
				'Downloads',
			])
		})

		test('lists letters for artists', async () => {
			const titles = rowTitles(await loader()('artists'))
			expect(titles[0]).toBe('#')
			expect(titles).toHaveLength(27)
		})

		test('turns a server error into a retry row', async () => {
			refreshUserPlaylists.mockRejectedValueOnce(new Error('offline'))
			expect(rowTitles(await loader()('playlists'))).toEqual([
				"Couldn't reach your Jellyfin server",
			])
		})

		test('asks to sign in again after a 401', async () => {
			refreshUserPlaylists.mockRejectedValueOnce({ response: { status: 401 } })
			expect(rowTitles(await loader()('playlists'))).toEqual([
				'Sign in again in Jellify on your phone',
			])
		})

		test('pages long lists with a lazy More row', async () => {
			refreshUserPlaylists.mockResolvedValueOnce(
				Array.from({ length: 150 }, (_, i) => ({ Id: `p${i}`, Name: `Playlist ${i}` })),
			)
			const template = (await loader()('playlists')) as CarPlayListTemplate
			const items = template.sections![0]!.items
			expect(items).toHaveLength(101)
			expect(items[100]).toMatchObject({
				id: 'playlists@100',
				title: 'More…',
				template: { id: 'playlists@100', title: 'Playlists', lazy: true },
			})
		})
	})

	describe('lists', () => {
		beforeEach(() => {
			getApi.mockReturnValue({})
			getUser.mockReturnValue({ id: 'user' })
			getLibrary.mockReturnValue({ musicLibraryId: 'music' })
			PlayerQueue.createPlaylist.mockClear()
			PlayerQueue.addTracksToPlaylist.mockClear()
			PlayerQueue.deletePlaylist.mockClear()
			mockGetItems.mockClear()
		})

		test('# looks up names before A', async () => {
			await loader()('albums') // registers the letter titles
			mockGetItems.mockResolvedValueOnce({
				data: { Items: [{ Id: 'x', Name: '10cc', AlbumArtist: '10cc' }] },
			})
			const template = (await loader()('albums:#')) as CarPlayListTemplate
			expect(mockGetItems).toHaveBeenCalledWith(
				expect.objectContaining({
					parentId: 'music',
					includeItemTypes: ['MusicAlbum'],
					nameLessThan: 'A',
					startIndex: 0,
					limit: 101,
				}),
			)
			expect(mockGetItems.mock.calls[0]![0]).not.toHaveProperty('nameStartsWith')
			expect(template.title).toBe('#')
			expect(template.sections![0]!.items[0]).toMatchObject({
				id: 'album:x',
				title: '10cc',
				subtitle: '10cc',
				template: { type: 'list', id: 'album:x', title: '10cc', lazy: true },
			})
		})

		test('a More page continues from its offset and keeps the list title', async () => {
			await loader()('artists') // registers the letter titles
			mockGetItems.mockResolvedValueOnce({
				data: {
					Items: Array.from({ length: 101 }, (_, i) => ({
						Id: `b${i}`,
						Name: `B artist ${i}`,
					})),
				},
			})
			const template = (await loader()('artists:B@100')) as CarPlayListTemplate
			expect(mockGetItems).toHaveBeenCalledWith(
				expect.objectContaining({
					includeItemTypes: ['MusicArtist'],
					nameStartsWith: 'B',
					startIndex: 100,
				}),
			)
			const items = template.sections![0]!.items
			expect(items).toHaveLength(101)
			expect(items[0]).toMatchObject({ id: 'artist:b0', subtitle: undefined })
			expect(items[100]).toMatchObject({
				id: 'artists:B@200',
				template: { id: 'artists:B@200', title: 'B' },
			})
		})

		test('an artist lists their albums, newest first', async () => {
			mockGetItems.mockResolvedValueOnce({
				data: { Items: [{ Id: 'a1', Name: 'Abbey Road', AlbumArtist: 'The Beatles' }] },
			})
			const template = (await loader()('artist:beatles')) as CarPlayListTemplate
			expect(mockGetItems).toHaveBeenCalledWith(
				expect.objectContaining({
					albumArtistIds: ['beatles'],
					sortBy: ['PremiereDate', 'SortName'],
					sortOrder: ['Descending'],
				}),
			)
			expect(rowTitles(template)).toEqual(['Abbey Road'])
		})

		test('an album lists only its songs, playable from a car playlist', async () => {
			mockGetItems.mockResolvedValueOnce({
				data: {
					Items: [
						...songs('t', 2),
						{ Id: 'video', Name: 'Music video', Type: 'MusicVideo' },
					],
				},
			})
			const template = (await loader()('album:abbey')) as CarPlayListTemplate
			expect(mockGetItems).toHaveBeenCalledWith(
				expect.objectContaining({ parentId: 'abbey', includeItemTypes: ['Audio'] }),
			)
			expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('jellify-aa:album:abbey')
			expect(PlayerQueue.addTracksToPlaylist).toHaveBeenCalledWith(
				'car',
				expect.arrayContaining([expect.objectContaining({ id: 't0' })]),
			)
			expect(template.sections![0]!.items).toEqual([
				expect.objectContaining({ id: 'car:0', playlistId: 'car', trackId: 't0' }),
				expect.objectContaining({ id: 'car:1', playlistId: 'car', trackId: 't1' }),
			])
		})

		test('opening a list again replaces its old car playlist unless it is playing', async () => {
			TrackPlayer.getState.mockResolvedValueOnce(playing('playing'))
			PlayerQueue.getAllPlaylists.mockReturnValueOnce(
				playlists(
					{ id: 'old', name: 'jellify-aa:album:abbey' },
					{ id: 'playing', name: 'jellify-aa:album:abbey' },
					{ id: 'other', name: 'jellify-aa:album:other' },
				),
			)
			mockGetItems.mockResolvedValueOnce({ data: { Items: songs('t', 1) } })
			await loader()('album:abbey')
			expect(PlayerQueue.deletePlaylist.mock.calls).toEqual([['old']])
		})

		test('an empty album says so without making a playlist', async () => {
			expect(rowTitles(await loader()('album:empty'))).toEqual(['Nothing here yet'])
			expect(PlayerQueue.createPlaylist).not.toHaveBeenCalled()
		})

		test('a playlist plays its songs', async () => {
			refreshPlaylistTracks.mockResolvedValueOnce(songs('p', 3))
			const template = (await loader()('playlist:mix')) as CarPlayListTemplate
			expect(refreshPlaylistTracks).toHaveBeenCalledWith({ Id: 'mix' })
			expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('jellify-aa:playlist:mix')
			expect(rowTitles(template)).toEqual(['Song 0', 'Song 1', 'Song 2'])
		})

		test('Favorites asks the server for favorite songs', async () => {
			mockGetItems.mockResolvedValueOnce({ data: { Items: songs('f', 1) } })
			await loader()('picks:favorites')
			expect(mockGetItems).toHaveBeenCalledWith(
				expect.objectContaining({
					parentId: 'music',
					includeItemTypes: ['Audio'],
					isFavorite: true,
					limit: 500,
				}),
			)
			expect(PlayerQueue.createPlaylist).toHaveBeenCalledWith('jellify-aa:picks:favorites')
		})

		test('Downloads lists the newest first, with local artwork and a castable URL', async () => {
			DownloadManager.getAllDownloadedTracks.mockResolvedValueOnce([
				{
					trackId: 'old',
					downloadedAt: 1,
					localArtworkPath: '/art/old.jpg',
					originalTrack: { id: 'old', title: 'Old', artwork: 'https://art/old' },
				},
				{
					trackId: 'new',
					downloadedAt: 2,
					originalTrack: { id: 'new', title: 'New', artwork: 'https://art/new' },
				},
			] as Partial<DownloadedTrack>[])
			const template = (await loader()('picks:downloads')) as CarPlayListTemplate
			expect(rowTitles(template)).toEqual(['New', 'Old'])
			const [tracks] = PlayerQueue.addTracksToPlaylist.mock.calls[0]!.slice(1) as [
				TrackItem[],
			]
			expect(tracks).toEqual([
				expect.objectContaining({
					id: 'new',
					url: 'https://server/Audio/new/universal',
					artwork: 'https://art/new',
				}),
				expect.objectContaining({
					id: 'old',
					url: 'https://server/Audio/old/universal',
					artwork: 'file:///art/old.jpg',
				}),
			])
		})

		test('Recently added lists every album and skips other items', async () => {
			fetchRecentlyAdded.mockResolvedValueOnce([
				{ Id: 'a1', Name: 'Abbey Road', Type: 'MusicAlbum' },
				{ Id: 's1', Name: 'Single song', Type: 'Audio' },
			])
			expect(rowTitles(await loader()('added'))).toEqual(['Abbey Road'])
		})

		test('Recently added says so when empty', async () => {
			fetchRecentlyAdded.mockResolvedValueOnce([])
			expect(rowTitles(await loader()('added'))).toEqual(['Nothing here yet'])
		})

		test('Home leaves out a row with no songs', async () => {
			fetchRecentlyPlayed.mockResolvedValueOnce([])
			fetchFrequentlyPlayed.mockResolvedValueOnce(songs('f', 1))
			fetchRecentlyAdded.mockResolvedValueOnce([])
			const [tiles] = ((await loader()('home')) as CarPlayListTemplate).sections!
			expect(tiles!.items.map((row) => row.id)).toEqual(['picks:frequents'])
		})

		test('an unknown list is empty', async () => {
			expect(((await loader()('nope')) as CarPlayListTemplate).sections).toEqual([])
		})
	})

	describe('album and artist buttons on Now Playing', () => {
		const onAlbumArtistPress = () =>
			CarPlayHelper.onAlbumArtistPress.mock.calls[0]![0] as (track: TrackItem) => void
		const track = (item: object) =>
			({
				id: 't',
				title: 'Come Together',
				album: 'Abbey Road',
				extraPayload: { item: JSON.stringify(item) },
			}) as unknown as TrackItem

		beforeEach(() => CarPlayHelper.push.mockClear())

		test('open the album', () => {
			onAlbumArtistPress()(track({ AlbumId: 'abbey', ArtistItems: [{ Id: 'b' }] }))
			expect(CarPlayHelper.push).toHaveBeenCalledWith({
				type: 'list',
				id: 'album:abbey',
				title: 'Abbey Road',
				lazy: true,
			})
		})

		test('fall back to the artist without an album', () => {
			onAlbumArtistPress()(track({ ArtistItems: [{ Id: 'b', Name: 'The Beatles' }] }))
			expect(CarPlayHelper.push).toHaveBeenCalledWith({
				type: 'list',
				id: 'artist:b',
				title: 'The Beatles',
				lazy: true,
			})
		})

		test('do nothing with neither', () => {
			onAlbumArtistPress()(track({}))
			expect(CarPlayHelper.push).not.toHaveBeenCalled()
		})
	})

	describe('reloading', () => {
		beforeEach(() => CarPlayHelper.reload.mockClear())

		test('reloads once the server is reachable again', () => {
			onNetworkChange({ isInternetReachable: true })
			expect(CarPlayHelper.reload).not.toHaveBeenCalled()
			onNetworkChange({ isInternetReachable: false })
			onNetworkChange({ isInternetReachable: null })
			expect(CarPlayHelper.reload).not.toHaveBeenCalled()
			onNetworkChange({ isInternetReachable: true })
			expect(CarPlayHelper.reload).toHaveBeenCalledTimes(1)
		})

		test('reloads when the user, server or library changes', () => {
			useJellifyStore.setState({ user: { id: 'someone-else' } as never })
			expect(CarPlayHelper.reload).toHaveBeenCalledTimes(1)
		})
	})

	test('retry rows reload their list', () => {
		const onSelect = CarPlayHelper.onSelect.mock.calls[0]![0] as (
			id: string,
			templateId: string,
		) => void
		onSelect('retry', 'playlists')
		expect(CarPlayHelper.reload).toHaveBeenCalledWith('playlists')
	})

	test('the title of an artwork row opens its whole list', () => {
		const onSelect = CarPlayHelper.onSelect.mock.calls[0]![0] as (
			id: string,
			templateId: string,
		) => void
		onSelect('picks:recents', 'home')
		expect(CarPlayHelper.push).toHaveBeenCalledWith({
			type: 'list',
			id: 'picks:recents',
			title: 'Play it again',
			lazy: true,
		})
	})
})
