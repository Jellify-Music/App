import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import {
	CarPlayHelper,
	PlayerQueue,
	type CarPlayImageRow,
	type CarPlayListItem,
	type CarPlayListTemplate,
	type CarPlayTemplate,
} from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getUserViewApi } from '@jellyfin/sdk/lib/utils/api/user-view-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../api/info'
import { queryClient } from '../../../../api/client'
import useJellifyStore from '../../../../stores/auth'
import { storage } from '../../../../constants/storage'
import { AA_PLAYLIST_NAME_PREFIX } from '../../../auto/android-auto'
import { registerCarPlayService } from '../../../auto/carplay'

type Loader = (templateId: string) => Promise<CarPlayTemplate | null | undefined>

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const carPlaylists = () =>
	PlayerQueue.getAllPlaylists().filter((playlist) =>
		playlist.name.startsWith(AA_PLAYLIST_NAME_PREFIX),
	)

let loadTemplate: Loader | undefined

const setTemplateLoader = CarPlayHelper.setTemplateLoader
CarPlayHelper.setTemplateLoader = (loader) => {
	loadTemplate = loader
	setTemplateLoader(loader)
}

const sections = async (templateId: string) =>
	((await loadTemplate!(templateId)) as CarPlayListTemplate).sections!

const rows = async (templateId: string) =>
	(await sections(templateId)).flatMap((section) => section.items) as CarPlayListItem[]

describe('CarPlay templates against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const userId = data.User!.Id!
		const api = JellyfinInfo.createApi(SERVER, data.AccessToken!, AXIOS_INSTANCE)
		const views = await getUserViewApi(api).getUserViews({ userId })
		const music = views.data.Items!.find((view) => view.CollectionType === 'music')!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken: data.AccessToken! },
			library: { musicLibraryId: music.Id!, musicLibraryName: music.Name ?? undefined },
		})
		queryClient.clear()
		registerCarPlayService()
	})

	afterAll(async () => {
		await Promise.all(carPlaylists().map((playlist) => PlayerQueue.deletePlaylist(playlist.id)))
		queryClient.clear()
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	if (Platform.OS !== 'ios') {
		it('does not register off iOS', () => {
			expect(loadTemplate).toBeUndefined()
		})
		return
	}

	it('registers the template loader', () => {
		expect(CarPlayHelper.isAvailable()).toBe(true)
		expect(loadTemplate).toBeDefined()
	})

	it('opens Home with artwork rows and the library shortcuts', async () => {
		const home = await sections('home')
		const tiles = home[0].items as CarPlayImageRow[]
		expect(tiles.length).toBeGreaterThan(0)
		expect(tiles.every((row) => row.type === 'imageRow' && row.multipleLines === true)).toBe(
			true,
		)
		expect(tiles.every((row) => row.elements.length <= 8)).toBe(true)
		const added = tiles.find((row) => row.id === 'added')!
		expect(added.title).toBe('Recently added')
		expect(added.elements.every((tile) => tile.id.startsWith('album:'))).toBe(true)

		const library = home[home.length - 1]
		expect(library.header).toBe('Your library')
		expect(library.items[0].id).toBe('picks:favorites')
	})

	it('lists 27 letters under Artists', async () => {
		const letters = await rows('artists')
		expect(letters.length).toBe(27)
		expect(letters[0].id).toBe('artists:#')
		expect(letters[26].id).toBe('artists:Z')
	})

	it('lists the artists under A as lazy lists', async () => {
		const artists = await rows('artists:A')
		expect(artists.length).toBeGreaterThan(0)
		expect(artists.every((artist) => artist.id.startsWith('artist:'))).toBe(true)
		expect(artists.every((artist) => artist.template?.lazy === true)).toBe(true)
	})

	it('opens an album as tracks backed by one car playlist', async () => {
		const albums = await rows('albums:B')
		const album = albums[0]
		expect(album.id.startsWith('album:')).toBe(true)

		const tracks = await rows(album.id)
		expect(tracks.length).toBeGreaterThan(0)
		const playlistId = tracks[0].playlistId!
		expect(tracks.every((track) => track.playlistId === playlistId && !!track.trackId)).toBe(
			true,
		)
		const playlist = PlayerQueue.getPlaylist(playlistId)
		expect(playlist?.name).toBe(`${AA_PLAYLIST_NAME_PREFIX}${album.id}`)
		expect(playlist?.tracks.length).toBe(tracks.length)

		await rows(album.id)
		const copies = carPlaylists().filter(
			(candidate) => candidate.name === `${AA_PLAYLIST_NAME_PREFIX}${album.id}`,
		)
		expect(copies.length).toBe(1)
		expect(copies[0].id === playlistId).toBe(false)
	})

	it('lists the playlists and plays the 324-track one in full', async () => {
		const playlists = await rows('playlists')
		expect(playlists.every((playlist) => playlist.id.startsWith('playlist:'))).toBe(true)
		const roadTrip = playlists.find((playlist) => playlist.title === 'Road Trip Mix')!
		expect((await rows(roadTrip.id)).length).toBe(324)
	})

	it('reloads open lists without throwing', () => {
		CarPlayHelper.reload()
		CarPlayHelper.reload('playlists')
	})

	it('asks to sign in when signed out', async () => {
		const { user } = useJellifyStore.getState()
		useJellifyStore.setState({ user: undefined })
		const items = await rows('home')
		useJellifyStore.setState({ user })
		expect(items.map((item) => item.title)).toEqual(['Open Jellify on your phone to sign in'])
	})
})
