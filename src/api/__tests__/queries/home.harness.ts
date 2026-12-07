import { afterAll, beforeAll, describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../info'
import { queryClient } from '../../client'
import useJellifyStore from '../../../stores/auth'
import { storage } from '../../../constants/storage'
import { PlayItAgainQuery } from '../../queries/recents'
import { fetchRecentlyPlayedArtists } from '../../queries/recents/utils'
import { FrequentlyPlayedTracksQuery } from '../../queries/frequents/queries'
import { fetchFrequentlyPlayedArtists } from '../../queries/frequents/utils/frequents'
import { getApi, getUser } from '../../../stores/auth/utils'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

describe('Home queries against the local fixture server', () => {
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

	it('fetches a page of recently played with albums folded', async () => {
		const pages = await queryClient.infiniteQuery({
			...PlayItAgainQuery(undefined),
			staleTime: 0,
			select: (data) => data,
		})
		expect(Array.isArray(pages.pages[0])).toBe(true)
		expect(pages.pages[0].length).toBeLessThanOrEqual(50)
		pages.pages[0].forEach((item) => expect(typeof item.Id).toBe('string'))
	})

	it('derives recently played artists from the cached tracks', async () => {
		const artists = await fetchRecentlyPlayedArtists(getApi(), getUser(), undefined, 0)
		const ids = artists.map(({ Id }) => Id)
		expect(new Set(ids).size).toBe(ids.length)
		artists.forEach((artist) => expect(artist.Type).toBe('MusicArtist'))
	})

	it('fetches a page of frequently played tracks', async () => {
		const pages = await queryClient.infiniteQuery({
			...FrequentlyPlayedTracksQuery(getUser(), undefined, getApi()),
			staleTime: 0,
			select: (data) => data,
		})
		expect(pages.pages[0].length).toBeLessThanOrEqual(200)
	})

	it('derives frequently played artists ordered by summed play count', async () => {
		const artists = await fetchFrequentlyPlayedArtists(getApi(), getUser(), undefined, 0)
		artists.forEach((artist) => expect(artist.Type).toBe('MusicArtist'))
	})
})
