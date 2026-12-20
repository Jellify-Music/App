import '../../../__tests__/support/app-setup'
import { afterAll, beforeAll, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, View } from 'nitro-ui-renderer'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { Alert } from 'app-alert'
import { DownloadManager } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import Root from '../../index'
import navigationRef from '../../navigation'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import { queryClient } from '../../../api/client'
import useJellifyStore from '../../../stores/auth'
import { useUsageSettingsStore } from '../../../stores/settings/usage'
import { storage } from '../../../constants/storage'
import { configureDownloadManager } from '../../../services/storage'
import { downloadItems } from '../../../hooks/downloads/functions'
import { StorageProvider, useStorageContext } from '../../../providers/Storage'
import { StreamingQuality } from '../../../enums/audio-quality'
import { formatBytes } from '../../../utils/formatting/bytes'
import i18n from '../../../i18n'
import RecycledList from '../../../components/Global/components/Lists/recycled-list'
import Button from '../../../components/Global/utils/button'
import { resolveGlyph } from '../../../theme/icon-glyph'
import { recordedWindowInsets, WithWindowSafeArea } from '../../../__tests__/support/window-insets'
import { bodyLineHeights, sizableTextMetrics } from '../../../theme/tokens'
import {
	hasPress,
	hasTestID,
	hasText,
	press,
	propsOfText,
	propsOfType,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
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

describe('Storage management screen against the local fixture server', () => {
	const previous = storage.getString('jellify-context-storage')
	const previousUsage = useUsageSettingsStore.getState()
	let track: BaseItemDto
	let context: StorageContext | undefined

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
		useUsageSettingsStore.setState({
			autoDownload: previousUsage.autoDownload,
			downloadQuality: previousUsage.downloadQuality,
		})
		if (previous === undefined) storage.remove('jellify-context-storage')
		else storage.set('jellify-context-storage', previous)
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('shows the empty state, settings and a downloaded track, and deletes it', async () => {
		recordPresses()
		useUsageSettingsStore.setState({
			autoDownload: false,
			downloadQuality: StreamingQuality.Original,
		})

		await render(
			<QueryClientProvider client={queryClient}>
				<WithWindowSafeArea>
					<StorageProvider>
						<Root />
						<Probe />
					</StorageProvider>
				</WithWindowSafeArea>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 30000 })
		await waitFor(() => expect(context?.summary?.downloadCount).toBe(0), { timeout: 30000 })

		navigationRef.dispatch(
			CommonActions.navigate('SettingsTab', { screen: 'StorageManagement' }),
		)
		await waitFor(() => expect(currentRouteName()).toBe('StorageManagement'))
		await waitFor(() => expect(hasTestID('settings-screen-storage')).toBe(true))
		await waitFor(() => expect(hasText(i18n.t('storage.overview'))).toBe(true))
		const { bottom } = recordedWindowInsets()
		expect(bottom).toBeGreaterThan(0)
		expect(
			propsOfType(RecycledList).map(
				(props) => (props.contentPadding as { bottom?: number } | undefined)?.bottom,
			),
		).toContain(bottom + 48)
		expect(hasText(i18n.t('storage.downloadSettings'))).toBe(true)
		expect(hasText(i18n.t('storage.autoDownload'))).toBe(true)
		expect(hasText(i18n.t('storage.downloadQuality'))).toBe(true)
		expect(hasText(i18n.t('storage.offlineLibrary'))).toBe(true)
		expect(hasText(i18n.t('storage.cachedCount', { count: 0 }))).toBe(true)
		expect(hasText(i18n.t('storage.empty'))).toBe(true)
		expect(hasText(i18n.t('storage.emptyHint'))).toBe(true)
		expect(hasPress(i18n.t('common.refresh'))).toBe(true)

		await waitFor(() => expect(hasText(formatBytes(0))).toBe(true))
		const sizedLine = sizableTextMetrics('2', undefined, bodyLineHeights['2']).lineHeight
		for (const text of [
			i18n.t('storage.overview'),
			formatBytes(0),
			i18n.t('storage.downloadQuality'),
			i18n.t('storage.downloadQualityDescription'),
			i18n.t('storage.offlineLibrary'),
		])
			expect(propsOfText(text)?.lineHeight).toBe(sizedLine)
		expect(propsOfText(i18n.t('storage.autoDownloadDescription'))?.lineHeight).toBe(
			sizableTextMetrics('2').lineHeight,
		)

		press(i18n.t('settings.quality.high'))
		await waitFor(() => expect(useUsageSettingsStore.getState().downloadQuality).toBe('high'))

		await downloadItems([track])
		await waitFor(
			async () =>
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(true),
			{ timeout: 60000 },
		)
		press(i18n.t('common.refresh'))
		await waitFor(() => expect(context!.summary?.downloadCount).toBe(1), { timeout: 30000 })
		await waitFor(() => expect(hasText(track.Name!)).toBe(true), { timeout: 30000 })
		expect(hasText(i18n.t('storage.cachedCount', { count: 1 }))).toBe(true)

		press(i18n.t('storage.clearAll'))
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
		expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(true)

		resetPresses()
		context!.toggleSelection(FIXTURE_TRACK_ID)
		await waitFor(() => expect(hasText(i18n.t('storage.readyToCleanUp'))).toBe(true))
		expect(hasText(i18n.t('storage.selectedCount', { count: 1 }))).toBe(true)
		press(i18n.t('common.clear'))
		await waitFor(() => expect(context!.selection[FIXTURE_TRACK_ID]).toBeFalsy())

		resetPresses()
		context!.toggleSelection(FIXTURE_TRACK_ID)
		const clearSize = i18n.t('storage.clearSize', {
			size: formatBytes(context!.summary!.audioBytes),
		})
		await waitFor(() => expect(hasPress(clearSize)).toBe(true))
		press(clearSize)
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(1)
		await waitFor(
			async () =>
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(false),
			{ timeout: 30000 },
		)
		await waitFor(() => expect(hasText(i18n.t('storage.empty'))).toBe(true))
	}, 240_000)

	it("clears one download from its row's clear button through upstream's 10 point hitSlop", async () => {
		queryClient.clear()
		recordPresses()
		await render(
			<QueryClientProvider client={queryClient}>
				<WithWindowSafeArea>
					<StorageProvider>
						<Root />
						<Probe />
					</StorageProvider>
				</WithWindowSafeArea>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'), { timeout: 30000 })
		await downloadItems([track])
		await waitFor(
			async () =>
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(true),
			{ timeout: 60000 },
		)
		navigationRef.dispatch(
			CommonActions.navigate('SettingsTab', { screen: 'StorageManagement' }),
		)
		await waitFor(() => expect(currentRouteName()).toBe('StorageManagement'))
		await waitFor(() =>
			expect(hasText(track.Name!) || hasPress(i18n.t('common.refresh'))).toBe(true),
		)
		if (!hasText(track.Name!)) press(i18n.t('common.refresh'))
		await waitFor(() => expect(hasText(track.Name!)).toBe(true), { timeout: 30000 })

		const clearDownload = propsOfType(Button).filter(
			(props) => props.accessibilityLabel === i18n.t('storage.clearDownload'),
		)
		expect(clearDownload.length).toBeGreaterThan(0)
		for (const props of clearDownload) expect(props.hitSlop).toBe(10)
		expect(propsOfText(resolveGlyph('broom'))?.ellipsizeMode).toBe('clip')

		const target = propsOfType(View).findLast(
			(props) =>
				props.gestureRecognizers !== undefined &&
				(props.layout as { margin?: number } | undefined)?.margin === -10,
		)
		const [recognizer] = target!.gestureRecognizers as {
			onLongPress: (event: { state: GestureRecognizerState }, view: unknown) => void
		}[]
		const view = {
			animateSpring: (_duration: number, _damping: number, changes: () => void) => {
				changes()
				return { startAnimation: () => {}, stopAnimation: () => {} }
			},
			setScale: () => {},
			opacity: 1,
		}
		recognizer.onLongPress({ state: GestureRecognizerState.Began }, view)
		recognizer.onLongPress({ state: GestureRecognizerState.Ended }, view)
		await waitFor(
			async () =>
				expect(await DownloadManager.isTrackDownloaded(FIXTURE_TRACK_ID)).toBe(false),
			{ timeout: 30000 },
		)
		await waitFor(() => expect(hasText(i18n.t('storage.empty'))).toBe(true))
	}, 180_000)
})
