import {
	afterEach,
	beforeEach,
	cleanup,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Root from '../../index'
import navigationRef from '../../navigation'
import GesturesScreen from '../../Settings/gestures'
import Track from '../../../components/Global/components/Track'
import useJellifyStore from '../../../stores/auth'
import { useSwipeSettingsStore } from '../../../stores/settings/gestures'
import { useNetworkStore } from '../../../stores/network'
import { storage } from '../../../constants/storage'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { SEPARATOR_HEIGHT } from '../../../components/Global/components/separator'
import { device, displayScale } from '../../../__tests__/support/row-height'
import i18n from '../../../i18n'
import {
	hasPress,
	hasTestID,
	press,
	pressTestID,
	recognizerOf,
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
	viewOfText,
	viewsColored,
} from '../../../__tests__/support/press'
import {
	openSettingsRoute,
	recordedWindowInsets,
	scrollContentBottomPaddings,
} from '../../../__tests__/support/window-insets'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

/** Upstream's frames in device pixels (uiautomator bounds on the same device, a whole number of pixels where the point model gives 97.125 and 49.875). */
const UPSTREAM_BOX_PIXELS: Record<string, { separated: number; below: number }> = {
	'android@2.625': { separated: 98, below: 51 },
}

const chips = ['favorite', 'add-to-playlist', 'add-to-queue', 'play-next'] as const

const track: BaseItemDto = {
	Id: 'track-1',
	Name: 'Song',
	IndexNumber: 3,
	RunTimeTicks: 2_450_000_000,
	ArtistItems: [{ Name: 'Artist' }],
	UserData: { Key: 'track-1', IsFavorite: false },
}

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function renderScreen(withTrack = false) {
	recordPresses()
	useJellifyStore.getState().setUser(user)
	await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<View layout={{ width: 400, height: 800 }}>
					{withTrack && <Track track={track} index={0} queue='Test' />}
					<GesturesScreen />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(hasTestID('swipe-right-chip-play-next')).toBe(true))
}

type Pan = { onPan: (recognizer: unknown, view: ViewRef) => void }

function swipeRowOpen() {
	for (let i = 0; i < 40; i++) {
		const pan = recognizerOf('', i) as unknown as Partial<Pan>
		if (!pan.onPan) continue
		Object.defineProperties(pan, {
			translation: { value: () => ({ x: 100, y: 0 }), configurable: true },
			velocity: { value: () => ({ x: 0, y: 0 }), configurable: true },
			location: { value: () => ({ x: 1, y: 1 }), configurable: true },
		})
		const row = viewOfTestID('swipe-right-chip-play-next')!
		for (const state of [
			GestureRecognizerState.Began,
			GestureRecognizerState.Changed,
			GestureRecognizerState.Ended,
		]) {
			Object.defineProperty(pan, 'state', { value: state, configurable: true })
			pan.onPan(pan, row)
		}
		return
	}
	throw new Error('No pan recognizer')
}

function persisted() {
	return JSON.parse(storage.getString('swipe-settings-storage') ?? '{}').state
}

beforeEach(() => {
	useNetworkStore.setState({ networkStatus: null })
	useSwipeSettingsStore.setState({
		left: ['ToggleFavorite', 'AddToPlaylist'],
		right: ['AddToQueue'],
	})
})

afterEach(async () => {
	await cleanup()
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
	useSwipeSettingsStore.setState({
		left: ['ToggleFavorite', 'AddToPlaylist'],
		right: ['AddToQueue'],
	})
})

describe('Gestures settings', () => {
	it('opens from the settings hub with every action chip on both sides', async () => {
		recordPresses()
		useJellifyStore.getState().setUser(user)
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
		await waitFor(() => expect(hasPress('Gestures')).toBe(true))
		press('Gestures')
		await waitFor(() => expect(currentRouteName()).toBe('Gestures'))
		for (const side of ['left', 'right']) {
			for (const chip of chips) {
				await waitFor(() => expect(hasTestID(`swipe-${side}-chip-${chip}`)).toBe(true))
			}
		}
		for (const label of ['Favorite', 'Add to Playlist', 'Play Later', 'Play Next']) {
			expect(hasPress(label)).toBe(true)
		}
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	})

	it('toggles Play Next on and off for each side and persists it', async () => {
		await renderScreen()
		pressTestID('swipe-left-chip-play-next')
		await waitFor(() =>
			expect(useSwipeSettingsStore.getState().left).toEqual([
				'ToggleFavorite',
				'AddToPlaylist',
				'PlayNext',
			]),
		)
		expect(persisted().left).toEqual(['ToggleFavorite', 'AddToPlaylist', 'PlayNext'])
		pressTestID('swipe-left-chip-play-next')
		await waitFor(() =>
			expect(useSwipeSettingsStore.getState().left).toEqual([
				'ToggleFavorite',
				'AddToPlaylist',
			]),
		)
		pressTestID('swipe-right-chip-play-next')
		await waitFor(() =>
			expect(useSwipeSettingsStore.getState().right).toEqual(['AddToQueue', 'PlayNext']),
		)
		pressTestID('swipe-right-chip-play-next')
		await waitFor(() => expect(useSwipeSettingsStore.getState().right).toEqual(['AddToQueue']))
		expect(persisted().right).toEqual(['AddToQueue'])
	})

	it('allows the same action on both sides and clearing a side', async () => {
		await renderScreen()
		pressTestID('swipe-right-chip-favorite')
		pressTestID('swipe-right-chip-add-to-queue')
		await waitFor(() =>
			expect(useSwipeSettingsStore.getState().right).toEqual(['ToggleFavorite']),
		)
		expect(useSwipeSettingsStore.getState().left).toContain('ToggleFavorite')
		pressTestID('swipe-right-chip-favorite')
		await waitFor(() => expect(useSwipeSettingsStore.getState().right).toEqual([]))
	})

	it('updates the swipe actions of a track row immediately', async () => {
		await renderScreen(true)
		expect(hasTestID('quick-action-left-0')).toBe(false)
		swipeRowOpen()
		await waitFor(() => expect(hasTestID('quick-action-left-1')).toBe(true))
		expect(hasTestID('quick-action-left-2')).toBe(false)
		expect(hasTestID('quick-action-right-0')).toBe(false)

		pressTestID('swipe-right-chip-play-next')
		await waitFor(() => expect(hasTestID('quick-action-right-1')).toBe(true))

		expect(hasTestID('quick-action-left-2')).toBe(false)
		pressTestID('swipe-left-chip-play-next')
		await waitFor(() => expect(hasTestID('quick-action-left-2')).toBe(true))
	})

	it("sizes the box as upstream, whose Separator takes its line's space but not the box's", async () => {
		await renderScreen()
		const description = viewOfText(i18n.t('settings.gestures.description'))!.getFrameInWindow()
		const heading = viewOfText(i18n.t('settings.gestures.swipeLeft'))!.getFrameInWindow()
		const chip = viewOfTestID('swipe-right-chip-play-next')!.getFrameInWindow()
		const box = viewsColored('borderColor', 'borderColor')
			.map((view) => view.getFrameInWindow())
			.filter((frame) => frame.y < description.y && frame.y + frame.height > chip.y)
			.sort((a, b) => b.height - a.height)[0]

		const separated = heading.y - (description.y + description.height)
		const below = box.y + box.height - (chip.y + chip.height)
		const measured = UPSTREAM_BOX_PIXELS[device]
		if (measured) {
			expect(Math.round(separated * displayScale)).toBe(measured.separated)
			expect(Math.round(below * displayScale)).toBe(measured.below)
			return
		}
		expect(
			Math.abs(separated - (2 * 18 + SEPARATOR_HEIGHT)) * displayScale,
		).toBeLessThanOrEqual(1)
		const upstream = 18 + 2 - SEPARATOR_HEIGHT
		expect(Math.abs(below - upstream) * displayScale).toBeLessThanOrEqual(1)
	})

	it('pads the bottom of its content with the window safe area', async () => {
		await openSettingsRoute('Gestures')
		const { bottom } = recordedWindowInsets()
		expect(bottom).toBeGreaterThan(0)
		await waitFor(() =>
			expect(scrollContentBottomPaddings()).toContain(Math.max(bottom, 16) + 16),
		)
	})
})
