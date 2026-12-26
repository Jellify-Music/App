import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NavigationContainer } from 'nitro-ui-navigation'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import Root from '../../index'
import navigationRef from '../../navigation'
import PlaybackScreen from '../../Settings/playback'
import useJellifyStore from '../../../stores/auth'
import { usePlayerSettingsStore } from '../../../stores/settings/player'
import { useStreamingDeviceProfileStore } from '../../../stores/profile'
import { getDeviceProfile } from '../../../utils/audio/device-profiles'
import { StreamingQuality } from '../../../enums/audio-quality'
import { DEFAULT_PLAYER_LOOKAHEAD } from '../../../configs/player/index.config'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasPress,
	press,
	recognizerOf,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import {
	openSettingsRoute,
	recordedWindowInsets,
	scrollContentBottomPaddings,
} from '../../../__tests__/support/window-insets'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const qualities = [
	['Original Quality', StreamingQuality.Original],
	['High (320kbps)', StreamingQuality.High],
	['Medium (256kbps)', StreamingQuality.Medium],
	['Low (192kbps)', StreamingQuality.Low],
] as const

// The radio circles go by their quality label, so the unlabeled pressables are the switches and the slider
const NORMALIZATION_SWITCH = 0
const QUALITY_BADGE_SWITCH = 1
const LOOKAHEAD_SLIDER = 2
const WIDTH = 400
const TRACK_WIDTH = WIDTH - 2 * (7 + 18 + 2)

const defaults = usePlayerSettingsStore.getState()

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function renderScreen() {
	recordPresses()
	let root: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(view) => {
					root = view
				}}
				layout={{ width: WIDTH, height: 800 }}>
				{/* The equalizer row navigates */}
				<NavigationContainer>
					<PlaybackScreen />
				</NavigationContainer>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(root!.getFrame().height).toBe(800))
	await waitFor(() => expect(hasPress('Low (192kbps)')).toBe(true))
}

function drag(state: GestureRecognizerState, x: number) {
	const slider = recognizerOf('', LOOKAHEAD_SLIDER)
	const handler = slider.onLongPress as unknown as (recognizer: unknown) => void
	handler({ state, location: () => ({ x, y: 0 }) })
}

beforeEach(() => {
	usePlayerSettingsStore.setState({
		streamingQuality: StreamingQuality.Original,
		enableAudioNormalization: false,
		displayAudioQualityBadge: false,
		lookahead: DEFAULT_PLAYER_LOOKAHEAD,
	})
})

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
	usePlayerSettingsStore.setState({
		...defaults,
		streamingQuality: StreamingQuality.Original,
		enableAudioNormalization: false,
		displayAudioQualityBadge: false,
		lookahead: DEFAULT_PLAYER_LOOKAHEAD,
	})
	useStreamingDeviceProfileStore
		.getState()
		.setDeviceProfile(getDeviceProfile(StreamingQuality.Original, 'stream'))
})

describe('Playback settings', () => {
	it('opens from the settings hub with the four streaming qualities', async () => {
		recordPresses()
		useJellifyStore.getState().setUser(user)
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
		await waitFor(() => expect(hasPress('Playback')).toBe(true))
		press('Playback')
		await waitFor(() => expect(currentRouteName()).toBe('Playback'))
		for (const [label] of qualities) await waitFor(() => expect(hasPress(label)).toBe(true))
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	})

	for (const [label, quality] of qualities.slice(1)) {
		it(`selects ${label} and switches the streaming device profile`, async () => {
			await renderScreen()
			press(label, 1)
			await waitFor(() =>
				expect(usePlayerSettingsStore.getState().streamingQuality).toBe(quality),
			)
			const { Id: _id, ...profile } = useStreamingDeviceProfileStore.getState().deviceProfile
			const { Id: _expectedId, ...expected } = getDeviceProfile(quality, 'stream')
			expect(profile).toEqual(expected)
			press('Original Quality', 1)
			await waitFor(() =>
				expect(usePlayerSettingsStore.getState().streamingQuality).toBe(
					StreamingQuality.Original,
				),
			)
		})
	}

	it('selects a quality from its radio circle', async () => {
		await renderScreen()
		// The circle renders before its label
		press('Medium (256kbps)', 0)
		await waitFor(() =>
			expect(usePlayerSettingsStore.getState().streamingQuality).toBe(
				StreamingQuality.Medium,
			),
		)
	})

	it('toggles audio normalization', async () => {
		await renderScreen()
		press('', NORMALIZATION_SWITCH)
		await waitFor(() =>
			expect(usePlayerSettingsStore.getState().enableAudioNormalization).toBe(true),
		)
		press('', NORMALIZATION_SWITCH)
		await waitFor(() =>
			expect(usePlayerSettingsStore.getState().enableAudioNormalization).toBe(false),
		)
		expect(usePlayerSettingsStore.getState().displayAudioQualityBadge).toBe(false)
	})

	it('toggles the quality badge', async () => {
		await renderScreen()
		press('', QUALITY_BADGE_SWITCH)
		await waitFor(() =>
			expect(usePlayerSettingsStore.getState().displayAudioQualityBadge).toBe(true),
		)
		expect(usePlayerSettingsStore.getState().enableAudioNormalization).toBe(false)
	})

	it('sets the lookahead for every whole step while dragging and on release', async () => {
		const calls: number[] = []
		usePlayerSettingsStore.setState({
			setLookahead: async (lookahead) => {
				calls.push(lookahead)
				await defaults.setLookahead(lookahead)
			},
		})
		await renderScreen()
		drag(GestureRecognizerState.Began, 0)
		for (const fraction of [0.1, 0.2, 0.3, 0.42]) {
			drag(GestureRecognizerState.Changed, TRACK_WIDTH * fraction)
		}
		drag(GestureRecognizerState.Ended, TRACK_WIDTH * 0.42)
		await waitFor(() => expect(usePlayerSettingsStore.getState().lookahead).toBe(4))
		expect(calls).toEqual([1, 2, 3, 4, 4])
	})

	it('clamps the lookahead to 0..10', async () => {
		await renderScreen()
		drag(GestureRecognizerState.Began, 0)
		drag(GestureRecognizerState.Changed, TRACK_WIDTH * 2)
		drag(GestureRecognizerState.Ended, TRACK_WIDTH * 2)
		await waitFor(() => expect(usePlayerSettingsStore.getState().lookahead).toBe(10))
		drag(GestureRecognizerState.Began, -TRACK_WIDTH)
		drag(GestureRecognizerState.Changed, -TRACK_WIDTH)
		drag(GestureRecognizerState.Ended, -TRACK_WIDTH)
		await waitFor(() => expect(usePlayerSettingsStore.getState().lookahead).toBe(0))
	})

	it('pads the bottom of its content with the window safe area', async () => {
		await openSettingsRoute('Playback')
		const { bottom } = recordedWindowInsets()
		expect(bottom).toBeGreaterThan(0)
		await waitFor(() =>
			expect(scrollContentBottomPaddings()).toContain(Math.max(bottom, 16) + 16),
		)
	})
})
