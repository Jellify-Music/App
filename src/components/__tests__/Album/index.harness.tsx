import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	cleanup,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { View, type ViewRef } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import { queryClient } from '../../../api/client'
import { JellyfinInfo } from '../../../api/info'
import { AlbumDiscsQueryKey } from '../../../api/queries/album/keys'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { storage } from '../../../constants/storage'
import useJellifyStore from '../../../stores/auth'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { AlbumHeaderRight } from '../../Album'
import { calculateRunTimeFromTicks } from '../../Global/utils/time-codes'
import { SEPARATOR_HEIGHT } from '../../Global/components/separator'
import { displayScale } from '../../../__tests__/support/row-height'
import {
	viewsColored,
	recordPresses,
	stopRecordingPresses,
	viewOfText,
} from '../../../__tests__/support/press'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

type Disc = { title: string; data: BaseItemDto[] }

describe('Album screen against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	let interceptor = -1
	let requests: URL[] = []
	let userId = ''
	let accessToken = ''
	let multiDiscAlbum: BaseItemDto

	const getJson = async <T,>(path: string) =>
		(await fetch(`${SERVER}${path}`, {
			headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
		}).then((response) => response.json())) as unknown as T

	const currentRouteName = () =>
		navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined

	async function openAlbum(album: BaseItemDto) {
		await render(
			<QueryClientProvider client={queryClient}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 10000 })
		navigationRef.dispatch(CommonActions.navigate('Album', { album }))
		await waitFor(() => expect(currentRouteName()).toBe('Album'))
	}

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
		const secondDisc = await getJson<{ Items: BaseItemDto[] }>(
			`/Items?userId=${userId}&IncludeItemTypes=Audio&Recursive=true&ParentIndexNumber=2&Limit=1`,
		)
		const albumId = secondDisc.Items[0]!.AlbumId!
		multiDiscAlbum = await getJson<BaseItemDto>(`/Users/${userId}/Items/${albumId}`)

		interceptor = AXIOS_INSTANCE.interceptors.request.use((config) => {
			requests.push(new URL(config.url!, config.baseURL ?? SERVER))
			return config
		})
	})

	afterEach(() => {
		stopRecordingPresses()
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

	it('opens the Album route and requests the album tracks and similar albums', async () => {
		await openAlbum(multiDiscAlbum)

		await waitFor(
			() => {
				const tracks = requests.find(
					(url) =>
						url.pathname === '/Items' &&
						url.searchParams.get('parentId') === multiDiscAlbum.Id,
				)
				expect(tracks).toBeDefined()
				expect(tracks!.searchParams.getAll('sortBy')).toEqual([
					'ParentIndexNumber',
					'IndexNumber',
					'SortName',
				])
				const similar = requests.find(
					(url) => url.pathname === `/Items/${multiDiscAlbum.Id}/Similar`,
				)
				expect(similar).toBeDefined()
				expect(similar!.searchParams.get('userId')).toBe(userId)
				expect(similar!.searchParams.get('limit')).toBe('30')
			},
			{ timeout: 15000 },
		)
	})

	it("gives the vertical Separator 1 pt between year and runtime, as upstream's", async () => {
		const { Items } = await getJson<{ Items: BaseItemDto[] }>(
			`/Items?userId=${userId}&IncludeItemTypes=MusicAlbum&Recursive=true&Limit=50`,
		)
		const album = Items.find((item) => item.ProductionYear && item.RunTimeTicks)!
		recordPresses()
		await openAlbum(album)
		const yearText = String(album.ProductionYear)
		const runtimeText = calculateRunTimeFromTicks(album.RunTimeTicks!)
		await waitFor(() =>
			expect(viewOfText(runtimeText)?.getFrameInWindow().x).toBeGreaterThan(0),
		)
		const year = viewOfText(yearText)!.getFrameInWindow()
		const runtime = viewOfText(runtimeText)!.getFrameInWindow()
		const lines = viewsColored('backgroundColor', 'borderColor').filter(
			(view) => Math.abs(view.getFrame().width - SEPARATOR_HEIGHT) * displayScale <= 1,
		)

		const between = runtime.x - (year.x + year.width)
		const upstream = 2 * 13 + SEPARATOR_HEIGHT
		// Within one device pixel; frames are float32 points, so a pixel off reads as 1.00003.
		expect(Math.round(Math.abs(between - upstream) * displayScale)).toBeLessThanOrEqual(1)
		expect(lines.length).toBeGreaterThan(0)
		expect(lines[0]!.translation.x).toBe(-0.5)
	})

	it('groups a multi-disc album into disc sections in track order', async () => {
		await openAlbum(multiDiscAlbum)

		const discs = await waitFor(
			() => {
				const data = queryClient.getQueryData<Disc[]>(AlbumDiscsQueryKey(multiDiscAlbum))
				expect(data).toBeDefined()
				return data!
			},
			{ timeout: 15000 },
		)
		expect(discs.length).toBeGreaterThan(1)
		const tracks = discs.flatMap((disc) => disc.data)
		expect(tracks.length).toBeGreaterThan(discs.length - 1)
		expect(discs.map((disc) => disc.title)).toEqual(
			[...discs.map((disc) => disc.title)].sort((a, b) => Number(a) - Number(b)),
		)
	})
})

describe('AlbumHeaderRight', () => {
	beforeEach(() => {
		useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	})

	afterEach(async () => {
		await cleanup()
		queryClient.clear()
		useJellifyStore.getState().setUser(undefined)
	})

	async function frameOf(albumTrackList: BaseItemDto[] | undefined) {
		let view: ViewRef | null = null
		await render(
			<ThemeProvider>
				<QueryClientProvider client={queryClient}>
					<View
						ref={(node) => {
							view = node
						}}
						layout={{ flexDirection: 'row', alignSelf: 'flex-start' }}>
						<AlbumHeaderRight
							album={{
								Id: 'album',
								Name: 'Album',
								UserData: { Key: 'album', IsFavorite: false },
							}}
							albumTrackList={albumTrackList}
						/>
					</View>
				</QueryClientProvider>
			</ThemeProvider>,
		)
		await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
		return view!.getFrame()
	}

	it('shows only the favourite button until the tracks load', async () => {
		const withoutTracks = await frameOf(undefined)
		const withTracks = await frameOf([{ Id: 'track-1' }])
		expect(withTracks.width).toBeGreaterThan(withoutTracks.width)
	})

	it('shows the remove-downloads icon for an album without tracks', async () => {
		const empty = await frameOf([])
		const withTracks = await frameOf([{ Id: 'track-1' }])
		expect(empty.width).toBeCloseTo(withTracks.width, 0)
	})
})
