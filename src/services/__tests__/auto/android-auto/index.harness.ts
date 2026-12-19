import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { AndroidAutoMediaLibraryHelper, PlayerQueue, type MediaItem } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getUserViewApi } from '@jellyfin/sdk/lib/utils/api/user-view-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../../api/info'
import { queryClient } from '../../../../api/client'
import useJellifyStore from '../../../../stores/auth'
import { storage } from '../../../../constants/storage'
import { AA_PLAYLIST_NAME_PREFIX, registerAndroidAutoService } from '../../../auto/android-auto'

type Loader = (argument: string) => Promise<MediaItem[] | null | undefined>

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

const carPlaylists = () =>
	PlayerQueue.getAllPlaylists().filter((playlist) =>
		playlist.name.startsWith(AA_PLAYLIST_NAME_PREFIX),
	)

let loadChildren: Loader | undefined
let search: Loader | undefined

const setChildrenLoader = AndroidAutoMediaLibraryHelper.setChildrenLoader
const setSearchHandler = AndroidAutoMediaLibraryHelper.setSearchHandler
AndroidAutoMediaLibraryHelper.setChildrenLoader = (loader) => {
	loadChildren = loader
	setChildrenLoader(loader)
}
AndroidAutoMediaLibraryHelper.setSearchHandler = (handler) => {
	search = handler
	setSearchHandler(handler)
}

describe('Android Auto media library against the local fixture server', () => {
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
		registerAndroidAutoService()
	})

	afterAll(async () => {
		await Promise.all(carPlaylists().map((playlist) => PlayerQueue.deletePlaylist(playlist.id)))
		queryClient.clear()
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	if (Platform.OS !== 'android') {
		it('does not register off Android', () => {
			expect(loadChildren).toBeUndefined()
			expect(search).toBeUndefined()
		})
		return
	}

	it('registers the folder loader and search handler', () => {
		expect(AndroidAutoMediaLibraryHelper.isAvailable()).toBe(true)
		expect(loadChildren).toBeDefined()
		expect(search).toBeDefined()
	})

	it('lists 27 letters under Artists', async () => {
		const letters = (await loadChildren!('artists'))!
		expect(letters.length).toBe(27)
		expect(letters[0].id).toBe('artists:#')
		expect(letters[26].id).toBe('artists:Z')
	})

	it('lists the artists under A', async () => {
		const artists = (await loadChildren!('artists:A'))!
		expect(artists.length).toBeGreaterThan(0)
		expect(artists.every((artist) => artist.id.startsWith('artist:'))).toBe(true)
		expect(artists.every((artist) => artist.layoutType === 'grid')).toBe(true)
	})

	it('opens Home with the quick picks first', async () => {
		const home = (await loadChildren!('home'))!
		expect(home.slice(0, 3).map((item) => item.id)).toEqual([
			'picks:recents',
			'picks:frequents',
			'picks:favorites',
		])
		expect(home.slice(3).every((item) => item.groupTitle === 'Recently added')).toBe(true)
	})

	it('lists the playlists', async () => {
		const playlists = (await loadChildren!('playlists'))!
		expect(playlists.length).toBeGreaterThan(0)
		expect(playlists.every((playlist) => playlist.id.startsWith('playlist:'))).toBe(true)
	})

	it('opens an album as playable tracks backed by one car playlist', async () => {
		const albums = (await loadChildren!('albums:B'))!
		const album = albums[0]
		expect(album.id.startsWith('album:')).toBe(true)

		const tracks = (await loadChildren!(album.id))!
		expect(tracks.length).toBeGreaterThan(0)
		expect(tracks.every((track) => track.isPlayable && track.mediaType === 'audio')).toBe(true)

		const [playlistId] = tracks[0].id.split(':')
		const playlist = PlayerQueue.getPlaylist(playlistId)
		expect(playlist?.name).toBe(`${AA_PLAYLIST_NAME_PREFIX}${album.id}`)
		expect(playlist?.tracks.length).toBe(tracks.length)

		await loadChildren!(album.id)
		const copies = carPlaylists().filter(
			(candidate) => candidate.name === `${AA_PLAYLIST_NAME_PREFIX}${album.id}`,
		)
		expect(copies.length).toBe(1)
		expect(copies[0].id === playlistId).toBe(false)
	})

	it('pages a 324-track playlist without a More row', async () => {
		const playlists = (await loadChildren!('playlists'))!
		const roadTrip = playlists.find((playlist) => playlist.title === 'Road Trip Mix')!
		const tracks = (await loadChildren!(roadTrip.id))!
		expect(tracks.length).toBe(324)
	})

	it('searches songs, artists and albums', async () => {
		const results = (await search!('Broken'))!
		expect(results.some((item) => item.groupTitle === 'Albums')).toBe(true)
	})

	it('asks to sign in when signed out', async () => {
		const { user } = useJellifyStore.getState()
		useJellifyStore.setState({ user: undefined })
		const items = (await loadChildren!('home'))!
		useJellifyStore.setState({ user })
		expect(items.map((item) => item.title)).toEqual(['Open Jellify on your phone to sign in'])
	})
})
