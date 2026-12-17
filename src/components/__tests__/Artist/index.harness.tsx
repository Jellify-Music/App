import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { JellyfinInfo } from '../../../api/info'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../../stores/auth'
import { ArtistProvider, useArtistContext } from '../../../providers/Artist'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

type ArtistContextValue = ReturnType<typeof useArtistContext>

describe('Artist screen against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	let interceptor = -1
	let requests: URL[] = []
	let userId = ''
	let accessToken = ''
	let artist: BaseItemDto

	const getJson = async <T,>(path: string) =>
		(await fetch(`${SERVER}${path}`, {
			headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
		}).then((response) => response.json())) as unknown as T

	const currentRouteName = () =>
		navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

	const findRequest = (path: string, param?: string) =>
		requests.find(
			(url) =>
				url.pathname === path &&
				(param === undefined || url.searchParams.get(param) === artist.Id),
		)

	beforeAll(async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		accessToken = data.AccessToken!
		userId = data.User!.Id!
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const albums = await getJson<{ Items: BaseItemDto[] }>(
			`/Items?userId=${userId}&IncludeItemTypes=MusicAlbum&Recursive=true&SortBy=SortName&Limit=1`,
		)
		const artistId = albums.Items[0]!.AlbumArtists![0]!.Id!
		artist = await getJson<BaseItemDto>(`/Users/${userId}/Items/${artistId}`)

		interceptor = AXIOS_INSTANCE.interceptors.request.use((config) => {
			requests.push(new URL(config.url!, config.baseURL ?? SERVER))
			return config
		})
	})

	afterEach(() => {
		requests = []
		queryClient.clear()
	})

	afterAll(async () => {
		AXIOS_INSTANCE.interceptors.request.eject(interceptor)
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('opens the Artist route and requests albums, featured on, similar artists and tracks', async () => {
		await render(
			<QueryClientProvider client={queryClient}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 10000 })
		navigationRef.dispatch(CommonActions.navigate('Artist', { artist }))
		await waitFor(() => expect(currentRouteName()).toBe('Artist'))

		await waitFor(
			() => {
				const albums = findRequest('/Items', 'albumArtistIds')
				expect(albums).toBeDefined()
				expect(albums!.searchParams.getAll('sortBy')).toEqual([
					'PremiereDate',
					'ProductionYear',
					'SortName',
				])
				expect(albums!.searchParams.get('sortOrder')).toBe('Descending')

				expect(findRequest('/Items', 'contributingArtistIds')).toBeDefined()
				expect(findRequest('/Items', 'artistIds')).toBeDefined()

				const similar = findRequest(`/Artists/${artist.Id}/Similar`)
				expect(similar).toBeDefined()
				expect(similar!.searchParams.get('userId')).toBe(userId)
				expect(similar!.searchParams.get('limit')).toBe('30')
			},
			{ timeout: 15000 },
		)

		const similarArtists = await waitFor(
			() => {
				const data = queryClient.getQueryData<BaseItemDto[]>(['SimilarItems', artist.Id])
				expect(data).toBeDefined()
				return data!
			},
			{ timeout: 15000 },
		)
		expect(similarArtists.length).toBeLessThan(31)
		expect(queryClient.getQueryData(['SIMILAR_ITEMS', artist.Id])).toBeUndefined()
	})

	it('refetches albums, featured on and similar artists on refresh', async () => {
		let context: ArtistContextValue | undefined
		function Probe() {
			context = useArtistContext()
			return null
		}

		await render(
			<QueryClientProvider client={queryClient}>
				<ArtistProvider artist={artist}>
					<Probe />
				</ArtistProvider>
			</QueryClientProvider>,
		)

		await waitFor(
			() => {
				expect(context!.fetchingAlbums).toBe(false)
				expect(context!.fetchingFeaturedOn).toBe(false)
				expect(context!.fetchingSimilarArtists).toBe(false)
			},
			{ timeout: 15000 },
		)
		expect(context!.artist).toBe(artist)
		expect(context!.albums!.length).toBeGreaterThan(0)

		requests = []
		context!.refresh()

		await waitFor(
			() => {
				expect(findRequest('/Items', 'albumArtistIds')).toBeDefined()
				expect(findRequest('/Items', 'contributingArtistIds')).toBeDefined()
				expect(findRequest(`/Artists/${artist.Id}/Similar`)).toBeDefined()
			},
			{ timeout: 15000 },
		)
		expect(context!.fetchingAlbums).toBe(false)
	})
})
