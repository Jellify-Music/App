import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../info'
import { queryClient } from '../../../client'
import useJellifyStore from '../../../../stores/auth'
import { storage } from '../../../../constants/storage'
import { LibrariesQuery, PlaylistLibraryQuery } from '../../../queries/libraries/queries'
import { fetchMusicLibraryIds } from '../../../queries/libraries/utils/music-libraries'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

describe('Library queries against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: data.User!.Id!, name: 'demo', accessToken: data.AccessToken! },
			library: undefined,
		})
		queryClient.clear()
	})

	afterAll(async () => {
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
		queryClient.clear()
	})

	it('lists only music libraries', async () => {
		const libraries = await queryClient.query({ ...LibrariesQuery(), staleTime: 0 })
		expect(libraries.length).toBeGreaterThan(0)
		libraries.forEach((library) => expect(library.CollectionType).toBe('music'))
	})

	it('resolves the ids of every music library', async () => {
		const ids = await fetchMusicLibraryIds(undefined)
		expect(ids.length).toBeGreaterThan(0)
		ids.forEach((id) => expect(typeof id).toBe('string'))
	})

	it('fetches the playlist library when the user has one', async () => {
		const library = await queryClient.query({ ...PlaylistLibraryQuery(), staleTime: 0 })
		if (library) expect(library.CollectionType).toBe('playlists')
	})
})
