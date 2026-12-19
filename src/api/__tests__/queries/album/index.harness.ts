import { afterAll, describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../info'
import useJellifyStore from '../../../../stores/auth'
import { fetchAlbumDiscs, fetchItem } from '../../../queries/item'
import { fetchRecentlyAdded } from '../../../queries/recents/utils'
import { fetchAlbums } from '../../../queries/album/utils/album'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

async function signIn() {
	const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
	const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
		authenticateUserByName: { Username: 'demo', Pw: '' },
	})
	const user = { id: data.User!.Id!, name: 'demo', accessToken: data.AccessToken! }
	useJellifyStore.setState({ server: { url: SERVER, address: ADDRESS }, user })
	return { api: JellyfinInfo.createApi(SERVER, user.accessToken, AXIOS_INSTANCE), user }
}

describe('album queries against a Jellyfin server', () => {
	afterAll(() => {
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	})

	it('fetches library albums, an album by id and its discs', async () => {
		const { api, user } = await signIn()

		const albums = await fetchAlbums(api, user, undefined, 0, undefined)
		expect(albums.length > 0).toBe(true)

		const album = await fetchItem(albums[0].Id, undefined, api)
		expect(album.Id).toBe(albums[0].Id)

		const discs = await fetchAlbumDiscs(api, album)
		expect(discs.length > 0).toBe(true)
		expect(discs[0].data.length > 0).toBe(true)
	})

	it('fetches recently added albums', async () => {
		const { api } = await signIn()

		const recent = await fetchRecentlyAdded(api, undefined, 0)
		expect(recent.length > 0).toBe(true)
	})
})
