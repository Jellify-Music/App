import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UnistylesRuntime, useUnistyles } from 'unistyles'
import Root from '../..'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { useAppSettingsStore } from '../../../stores/settings/app'
import sk from '../../../i18n/locales/sk.json'
import { mmkvStateStorage } from '../../../constants/storage'
import { ThemeProvider, useThemeName } from '../../../theme'
import {
	hasPress,
	press,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import {
	openSettingsRoute,
	recordedWindowInsets,
	scrollContentBottomPaddings,
} from '../../../__tests__/support/window-insets'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const themeLabels = ['Match Device', 'Light', 'Dark', 'OLED Black'] as const
const presetLabels = ['Haze', 'Ocean', 'Forest', 'Sunset', 'Peanut'] as const

let seen: { name?: string; unistyles?: string } = {}

function Probe() {
	const name = useThemeName()
	const { rt } = useUnistyles()
	seen = { name, unistyles: rt.themeName }
	return null
}

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

function persistedSettings() {
	const raw = mmkvStateStorage.getItem('app-settings-storage') as string | null
	return raw ? JSON.parse(raw).state : undefined
}

async function openAppearance() {
	recordPresses()
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<ThemeProvider>
				<Probe />
				<Root />
			</ThemeProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	await waitFor(() => expect(hasPress('Appearance')).toBe(true))
	press('Appearance')
	resetPresses()
	await waitFor(() => expect(currentRouteName()).toBe('Appearance'))
	await waitFor(() => expect(hasPress('Peanut')).toBe(true))
}

afterEach(() => {
	stopRecordingPresses()
	useAppSettingsStore.setState({
		theme: 'system',
		colorPreset: 'haze',
		hideRunTimes: false,
		hideItemIndicators: false,
		language: 'system',
	})
	useJellifyStore.getState().setUser(undefined)
	UnistylesRuntime.setTheme('haze_dark')
})

describe('Appearance settings', () => {
	it('renders the theme cards, the colour scheme cards and both switches', async () => {
		await openAppearance()
		for (const label of [...themeLabels, ...presetLabels]) expect(hasPress(label)).toBe(true)
		expect(hasPress('')).toBe(true)
	})

	it('re-themes the app when a colour preset is picked and restores Haze', async () => {
		useAppSettingsStore.setState({ theme: 'dark', colorPreset: 'haze' })
		await openAppearance()
		await waitFor(() => expect(seen.name).toBe('haze_dark'))

		press('Ocean')
		await waitFor(() => expect(seen.unistyles).toBe('ocean_dark'))
		expect(useAppSettingsStore.getState().colorPreset).toBe('ocean')

		press('Haze')
		await waitFor(() => expect(seen.unistyles).toBe('haze_dark'))
		expect(persistedSettings()?.colorPreset).toBe('haze')
	})

	it('applies each theme card immediately', async () => {
		useAppSettingsStore.setState({ theme: 'dark', colorPreset: 'forest' })
		await openAppearance()

		press('Light')
		await waitFor(() => expect(seen.unistyles).toBe('forest_light'))
		press('OLED Black')
		await waitFor(() => expect(seen.unistyles).toBe('forest_oled'))
		press('Dark')
		await waitFor(() => expect(seen.unistyles).toBe('forest_dark'))
		press('Match Device')
		await waitFor(() => expect(useAppSettingsStore.getState().theme).toBe('system'))
		expect(['forest_light', 'forest_dark']).toContain(seen.name)
		expect(persistedSettings()?.theme).toBe('system')
	})

	it('switches language at once and keeps the choice', async () => {
		await openAppearance()
		press('Slovenčina')
		await waitFor(() => expect(hasPress(sk.settings.appearance.themes.dark)).toBe(true))
		expect(persistedSettings()?.language).toBe('sk')
	})

	it('toggles Hide Runtimes and Hide Card Indicators', async () => {
		await openAppearance()

		press('', 0)
		await waitFor(() => expect(useAppSettingsStore.getState().hideRunTimes).toBe(true))
		expect(useAppSettingsStore.getState().hideItemIndicators).toBe(false)

		press('', 1)
		await waitFor(() => expect(useAppSettingsStore.getState().hideItemIndicators).toBe(true))
		expect(persistedSettings()).toMatchObject({ hideRunTimes: true, hideItemIndicators: true })
	})

	it('keeps the picked preset after leaving and re-entering the screen', async () => {
		await openAppearance()
		press('Sunset')
		await waitFor(() => expect(seen.name?.startsWith('sunset_')).toBe(true))

		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		navigationRef.dispatch(CommonActions.navigate('Appearance'))
		await waitFor(() => expect(currentRouteName()).toBe('Appearance'))
		await waitFor(() => expect(hasPress('Sunset')).toBe(true))
		expect(useAppSettingsStore.getState().colorPreset).toBe('sunset')
		expect(persistedSettings()?.colorPreset).toBe('sunset')
	})

	it('pads the bottom of its content with the window safe area', async () => {
		await openSettingsRoute('Appearance')
		const { bottom } = recordedWindowInsets()
		expect(bottom).toBeGreaterThan(0)
		await waitFor(() =>
			expect(scrollContentBottomPaddings()).toContain(Math.max(bottom, 16) + 16),
		)
	})
})
