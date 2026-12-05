import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../info'
import useJellifyStore from '../../../../stores/auth'
import { fetchItem } from '../../../queries/item'
import {
	fetchArtistAlbums,
	fetchArtistFeaturedOn,
	fetchArtists,
} from '../../../queries/artist/utils/artist'

const SERVER = 'https://jellyfin.jellify.app'

describe('artist queries against the hosted server', () => {
	let userId = ''
	let artistId = ''

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'jerry', Pw: '' },
		})
		userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: 'jellyfin.jellify.app' } as never,
			user: { id: userId, name: 'jerry', accessToken: data.AccessToken! },
			library: undefined,
		})
		const api = JellyfinInfo.createApi(SERVER, data.AccessToken!, AXIOS_INSTANCE)
		const albums = await getLibraryApi(api).getItems({
			includeItemTypes: [BaseItemKind.MusicAlbum],
			recursive: true,
			limit: 1,
		})
		artistId = albums.data.Items![0].AlbumArtists![0].Id!
	})

	afterAll(() => {
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	})

	it('fetches album artists', async () => {
		const artists = await fetchArtists(useJellifyStore.getState().user, undefined, 0, undefined)
		expect(artists.length > 0).toBe(true)
		expect(typeof artists[0].Id).toBe('string')
	})

	it('fetches an artist by id', async () => {
		const artist = await fetchItem(artistId)
		expect(artist.Id).toBe(artistId)
	})

	it('fetches artist albums and featured on', async () => {
		const artist = await fetchItem(artistId)
		const albums = await fetchArtistAlbums(artist)
		expect(albums.length > 0).toBe(true)
		const featured = await fetchArtistFeaturedOn(undefined, artist)
		expect(Array.isArray(featured)).toBe(true)
	})
})
