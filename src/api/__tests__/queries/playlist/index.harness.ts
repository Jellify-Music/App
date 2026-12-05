import { afterAll, describe, expect, it } from 'nitro-ui-harness'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../info'
import useJellifyStore from '../../../../stores/auth'
import {
	fetchPlaylistTracks,
	fetchPublicPlaylists,
	fetchUserPlaylists,
} from '../../../queries/playlist/utils'

const SERVER = 'https://jellyfin.jellify.app'

async function signIn() {
	const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
	const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
		authenticateUserByName: { Username: 'jerry', Pw: '' },
	})
	const user = { id: data.User!.Id!, name: 'jerry', accessToken: data.AccessToken! }
	useJellifyStore.setState({ server: { url: SERVER, address: 'jellyfin.jellify.app' }, user })
	return { api: JellyfinInfo.createApi(SERVER, user.accessToken, AXIOS_INSTANCE), user }
}

describe('playlist queries against a Jellyfin server', () => {
	afterAll(() => {
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	})

	it('fetches user and public playlists and their tracks', async () => {
		const { api, user } = await signIn()

		const userPlaylists = await fetchUserPlaylists(undefined, user, api)
		expect(Array.isArray(userPlaylists)).toBe(true)

		const publicPlaylists = await fetchPublicPlaylists(undefined, api)
		expect(Array.isArray(publicPlaylists)).toBe(true)

		const playlist = [...userPlaylists, ...publicPlaylists][0]
		if (playlist?.Id) {
			const tracks = await fetchPlaylistTracks(playlist.Id, undefined, api)
			expect(Array.isArray(tracks)).toBe(true)
		}
	})
})
