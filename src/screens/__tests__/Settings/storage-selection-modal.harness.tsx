import '../../../__tests__/support/app-setup'
import {
	afterAll,
	beforeAll,
	cleanup,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { DownloadManager, type DownloadedTrack } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import Root from '../../index'
import navigationRef from '../../navigation'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import useJellifyStore from '../../../stores/auth'
import { storage } from '../../../constants/storage'
import { configureDownloadManager } from '../../../services/storage'
import { downloadItems } from '../../../hooks/downloads/functions'
import { StorageProvider, useStorageContext } from '../../../providers/Storage'
import i18n from '../../../i18n'
import ALL_DOWNLOADS_KEY from '../../../hooks/downloads/keys'
import { SEPARATOR_HEIGHT } from '../../../components/Global/components/separator'
import { displayScale } from '../../../__tests__/support/row-height'
import {
	hasPress,
	hasText,
	press,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
	viewOfText,
	viewsColored,
} from '../../../__tests__/support/press'
import { findFixtureTrackId } from '../../../__tests__/support/fixture-items'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
/** Looked up by name in `beforeAll`: fixture ids depend on where the fixture lives. */
let FIXTURE_TRACK_ID = ''
const SERVER = `http://${ADDRESS}`

type StorageContext = ReturnType<typeof useStorageContext>

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

describe('Storage selection review sheet against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	let track: BaseItemDto
	let context: StorageContext | undefined
	const downloads: DownloadedTrack[] = [1, 2].map((n) => ({
		trackId: `selected-${n}`,
		originalTrack: {
			id: `selected-${n}`,
			title: `Selected ${n}`,
			artist: 'Artist',
			album: `Album ${n}`,
			duration: 60,
			url: '',
		},
		localPath: '',
		downloadedAt: Date.UTC(2026, 0, n * 10),
		fileSize: n * 1_000_000,
		storageLocation: 'private',
	}))

	function Probe() {
		context = useStorageContext()
		return null
	}

	beforeAll(async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const accessToken = data.AccessToken!
		const userId = data.User!.Id!
		FIXTURE_TRACK_ID = await findFixtureTrackId({ server: SERVER, userId, accessToken })
		useJellifyStore.setState({
			server: { url: SERVER, address: ADDRESS },
			user: { id: userId, name: 'demo', accessToken },
			library: undefined,
		})
		const items = (await fetch(
			`${SERVER}/Items?userId=${userId}&Ids=${FIXTURE_TRACK_ID}&Fields=MediaSources`,
			{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
		).then((response) => response.json())) as unknown as { Items: BaseItemDto[] }
		track = items.Items[0]

		configureDownloadManager()
		if (await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID))
			await DownloadManager.deleteDownloadedTrack(FIXTURE_TRACK_ID)
		queryClient.clear()
	})

	afterAll(async () => {
		stopRecordingPresses()
		await DownloadManager.deleteDownloadedTrack(FIXTURE_TRACK_ID).catch(() => undefined)
		queryClient.clear()
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('reviews the selected downloads and deletes them on confirm', async () => {
		recordPresses()
		await downloadItems([track])
		await waitFor(
			async () =>
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(true),
			{ timeout: 60000 },
		)

		await render(
			<QueryClientProvider client={queryClient}>
				<StorageProvider>
					<Root />
					<Probe />
				</StorageProvider>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 30000 })
		await waitFor(() => expect(context?.summary?.downloadCount).toBe(1), { timeout: 30000 })
		expect(context!.summary!.audioBytes).toBeGreaterThan(0)

		navigationRef.dispatch(
			CommonActions.navigate('SettingsTab', { screen: 'StorageSelectionReview' }),
		)
		await waitFor(() => expect(currentRouteName()).toBe('StorageSelectionReview'))
		await waitFor(() => expect(hasText(i18n.t('storage.noneSelected'))).toBe(true))
		expect(hasText(i18n.t('storage.noneSelectedHint'))).toBe(true)
		expect(hasText(i18n.t('storage.reviewSelection'))).toBe(true)

		resetPresses()
		context!.toggleSelection(FIXTURE_TRACK_ID)
		await waitFor(() => expect(hasText(i18n.t('storage.deleteDownloads'))).toBe(true))
		expect(hasText(i18n.t('storage.readyToRemove', { count: 1 }))).toBe(true)
		expect(hasText(track.Name!)).toBe(true)
		expect(hasPress(i18n.t('common.clear'))).toBe(true)

		press(i18n.t('common.clear'))
		await waitFor(() => expect(context!.selection[FIXTURE_TRACK_ID]).toBeFalsy())
		await waitFor(() => expect(hasText(i18n.t('storage.noneSelected'))).toBe(true))

		resetPresses()
		context!.toggleSelection(FIXTURE_TRACK_ID)
		await waitFor(() => expect(hasPress(i18n.t('storage.deleteDownloads'))).toBe(true))
		expect(hasPress(i18n.t('storage.deleteDownloads'))).toBe(true)
		press(i18n.t('storage.deleteDownloads'))

		await waitFor(
			async () =>
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(false),
			{ timeout: 30000 },
		)
		await waitFor(() => expect(currentRouteName()).not.toBe('StorageSelectionReview'))
		await waitFor(() => expect(context!.summary?.downloadCount).toBe(0))
		expect(context!.selection[FIXTURE_TRACK_ID]).toBeUndefined()
		expect(context!.isDeleting).toBe(false)
	}, 180_000)

	it("draws upstream's backgroundFocus Separator between downloads without adding a gap", async () => {
		await cleanup()
		recordPresses()
		queryClient.setQueryData(ALL_DOWNLOADS_KEY, downloads)
		await render(
			<QueryClientProvider client={queryClient}>
				<StorageProvider>
					<Root />
					<Probe />
				</StorageProvider>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 30000 })
		navigationRef.dispatch(
			CommonActions.navigate('SettingsTab', { screen: 'StorageSelectionReview' }),
		)
		await waitFor(() => expect(currentRouteName()).toBe('StorageSelectionReview'))
		resetPresses()
		for (const download of downloads) context!.toggleSelection(download.trackId)
		await waitFor(() => expect(hasText('Selected 2')).toBe(true))

		const savedAt = i18n.t('storage.savedAt', {
			date: new Date(downloads[0].downloadedAt).toLocaleDateString(undefined, {
				month: 'short',
				day: 'numeric',
			}),
		})
		await waitFor(() =>
			expect(viewOfText('Selected 2')?.getFrameInWindow().y).toBeGreaterThan(0),
		)
		const first = viewOfText(savedAt)!.getFrameInWindow()
		const second = viewOfText('Selected 2')!.getFrameInWindow()
		const between = second.y - (first.y + first.height)
		expect(Math.abs(between - 2 * 13) * displayScale).toBeLessThanOrEqual(1)
		const lines = viewsColored('backgroundColor', 'backgroundFocus').filter(
			(view) => Math.abs(view.getFrame().height - SEPARATOR_HEIGHT) * displayScale <= 1,
		)
		expect(lines).toHaveLength(1)
		const line = lines[0]!.getFrameInWindow()
		const itemBottom = first.y + first.height + 13
		expect(lines[0]!.translation.y).toBe(-0.5)
		expect(Math.abs(line.y - itemBottom)).toBeLessThanOrEqual(0.5 + 1 / displayScale)
		expect(Math.abs(line.height - SEPARATOR_HEIGHT) * displayScale).toBeLessThanOrEqual(1)
	})
})
