import { QueryClientProvider } from '@tanstack/react-query'
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { DownloadManager } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import type { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import ContextSheet from '../../Context'
import { closeContextSheet, openContextSheet } from '../../../stores/context'
import { closeAudioSpecsSheet } from '../../../stores/audio-specs'
import useAudioSpecsSheetStore from '../../../stores/audio-specs'
import useContextSheetStore from '../../../stores/context'
import useJellifyStore from '../../../stores/auth'
import usePlayerStore from '../../../stores/player'
import navigationRef from '../../../screens/navigation'
import { configureDownloadManager } from '../../../services/storage'
import { storage } from '../../../constants/storage'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasPress,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import { restoreUserDataLater } from '../../../__tests__/support/fixture-writes'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const TRACK_ID = 'fb6970e4ab9f7c7f1f2d4c4331ecf8e5'

const label = (key: string): string => i18n.t(`context.${key}` as 'context.goTo')

describe('Context sheet row actions against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const dispatched: { type: string; payload?: { name: string; params: unknown } }[] = []
	const originalDispatch = navigationRef.dispatch
	const originalIsReady = navigationRef.isReady
	let accessToken = ''
	let userId = ''
	let track: BaseItemDto

	const get = (path: string) =>
		fetch(`${SERVER}${path}`, {
			headers: { Authorization: `MediaBrowser Token="${accessToken}"` },
		}).then((response) => response.json()) as Promise<Record<string, unknown>>

	const serverIsFavorite = async () =>
		((await get(`/Users/${userId}/Items/${TRACK_ID}`)).UserData as { IsFavorite: boolean })
			.IsFavorite

	async function renderSheet() {
		await render(
			<QueryClientProvider client={queryClient}>
				<ThemeProvider>
					<View layout={{ width: 400, height: 800 }}>
						<ContextSheet />
					</View>
				</ThemeProvider>
			</QueryClientProvider>,
		)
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
		const items = (await get(`/Items?userId=${userId}&Ids=${TRACK_ID}&Fields=MediaSources`))
			.Items as BaseItemDto[]
		track = items[0]!
		configureDownloadManager()
		if (await DownloadManager.isTrackDownloaded(TRACK_ID))
			await DownloadManager.deleteDownloadedTrack(TRACK_ID)
	})

	afterAll(async () => {
		await DownloadManager.deleteDownloadedTrack(TRACK_ID).catch(() => undefined)
		queryClient.clear()
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	beforeEach(() => {
		dispatched.length = 0
		navigationRef.isReady = () => true
		navigationRef.dispatch = ((action: never) => {
			dispatched.push(action)
		}) as typeof navigationRef.dispatch
		queryClient.clear()
		recordPresses()
	})

	afterEach(() => {
		navigationRef.dispatch = originalDispatch
		navigationRef.isReady = originalIsReady
		closeContextSheet()
		closeAudioSpecsSheet()
		usePlayerStore.setState({ isPlayerOpen: false })
		stopRecordingPresses()
	})

	it('toggles the favourite on the server and keeps the sheet open', async () => {
		if (await serverIsFavorite()) throw new Error('fixture track is already a favourite')
		await restoreUserDataLater({ server: SERVER, userId, accessToken }, [TRACK_ID])
		await renderSheet()
		openContextSheet({ item: { ...track, UserData: undefined } })
		await waitFor(() => expect(hasPress(label('addToFavorites'))).toBe(true))

		press(label('addToFavorites'))
		await waitFor(() => expect(hasPress(label('removeFromFavorites'))).toBe(true), {
			timeout: 15000,
		})
		expect(await serverIsFavorite()).toBe(true)
		expect(useContextSheetStore.getState().context).toBeDefined()

		press(label('removeFromFavorites'))
		await waitFor(async () => expect(await serverIsFavorite()).toBe(false), {
			timeout: 15000,
		})
		expect(useContextSheetStore.getState().context).toBeDefined()
	}, 60_000)

	it('downloads the track, then removes the download', async () => {
		await renderSheet()
		openContextSheet({ item: track })
		await waitFor(() => expect(hasPress(label('download'))).toBe(true))

		press(label('download'))
		await waitFor(() => expect(hasPress(label('removeDownload'))).toBe(true), {
			timeout: 60000,
		})
		expect(await DownloadManager.isTrackDownloaded(TRACK_ID)).toBe(true)
		expect(useContextSheetStore.getState().context).toBeDefined()

		press(label('removeDownload'))
		await waitFor(async () =>
			expect(await DownloadManager.isTrackDownloaded(TRACK_ID)).toBe(false),
		)
	}, 120_000)

	it('closes the sheet and opens the audio specs sheet', async () => {
		const streamingMediaSourceInfo = { Id: 'stream' } as MediaSourceInfo
		await renderSheet()
		openContextSheet({ item: track, streamingMediaSourceInfo })
		await waitFor(() => expect(hasPress(label('openAudioSpecs'))).toBe(true))

		press(label('openAudioSpecs'))
		expect(useContextSheetStore.getState().context).toBeUndefined()
		expect(useAudioSpecsSheetStore.getState().params).toEqual({
			item: track,
			streamingMediaSourceInfo,
			downloadedMediaSourceInfo: undefined,
		})
	})

	it('goes to the mix, album and artist through the helper and closes the player', async () => {
		usePlayerStore.setState({ isPlayerOpen: true })
		await renderSheet()
		openContextSheet({ item: track })
		await waitFor(() => expect(hasPress(label('goToMix'))).toBe(true))
		await waitFor(() =>
			expect(hasPress(i18n.t('context.goTo', { name: track.Album! }))).toBe(true),
		)
		await waitFor(() =>
			expect(hasPress(i18n.t('context.goTo', { name: track.ArtistItems![0]!.Name! }))).toBe(
				true,
			),
		)

		press(label('goToMix'))
		expect(useContextSheetStore.getState().context).toBeUndefined()
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
		await waitFor(() => expect(dispatched).toHaveLength(1))
		expect(dispatched[0]!.payload!.name).toBe('InstantMix')

		openContextSheet({ item: track })
		await waitFor(() =>
			expect(hasPress(i18n.t('context.goTo', { name: track.Album! }))).toBe(true),
		)
		press(i18n.t('context.goTo', { name: track.Album! }))
		await waitFor(() => expect(dispatched).toHaveLength(2))
		expect(dispatched[1]!.payload!.name).toBe('Album')

		openContextSheet({ item: track })
		const artistLabel = i18n.t('context.goTo', { name: track.ArtistItems![0]!.Name! })
		await waitFor(() => expect(hasPress(artistLabel)).toBe(true))
		press(artistLabel)
		await waitFor(() => expect(dispatched).toHaveLength(3))
		expect(dispatched[2]!.payload!.name).toBe('Artist')
	}, 60_000)

	it('pushes onto the passed stack for album and artist, keeping the player open', async () => {
		const navigate: { name: string; params: unknown }[] = []
		usePlayerStore.setState({ isPlayerOpen: true })
		await renderSheet()
		openContextSheet({
			item: track,
			navigation: {
				navigate: (name: string, params: unknown) => navigate.push({ name, params }),
			} as never,
		})
		const albumLabel = i18n.t('context.goTo', { name: track.Album! })
		await waitFor(() => expect(hasPress(albumLabel)).toBe(true))
		press(albumLabel)
		expect(useContextSheetStore.getState().context).toBeUndefined()
		expect(navigate.map(({ name }) => name)).toEqual(['Album'])
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
		expect(dispatched).toHaveLength(0)
	})
})
