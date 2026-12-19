import {
	afterEach,
	beforeEach,
	cleanup,
	describe,
	expect,
	it,
	render,
	spyOn,
	waitFor,
} from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Alert } from 'app-alert'
import { OTAUpdateManager } from 'app-ota'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { useAppSettingsStore } from '../../../stores/settings/app'
import { useDeveloperSettingsStore } from '../../../stores/settings/developer'
import {
	hasPress,
	hasTestID,
	hasText,
	press,
	pressTestID,
	recognizerOfTestID,
	recognizersOf,
	resetPresses,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import {
	openSettingsRoute,
	recordedWindowInsets,
	scrollContentBottomPaddings,
} from '../../../__tests__/support/window-insets'

const user = { id: 'user', name: 'demo', accessToken: 'token' }
const restores: (() => void)[] = []

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openPrivacyDeveloper() {
	recordPresses()
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(hasPress('Privacy & Developer')).toBe(true))
	press('Privacy & Developer')
	resetPresses()
	await waitFor(() => expect(currentRouteName()).toBe('PrivacyDeveloper'))
	await waitFor(() => expect(hasTestID('settings-screen-privacy-developer')).toBe(true))
}

function pressSubmitPr() {
	const unlabelled = recognizersOf('')
	const clearButton: unknown = hasTestID('input-clear-button')
		? recognizerOfTestID('input-clear-button')
		: undefined
	const submit = unlabelled.filter((recognizer) => recognizer !== clearButton)[3]
	press('', unlabelled.indexOf(submit!))
}

beforeEach(() => {
	useAppSettingsStore.setState({ sendMetrics: false, reducedHaptics: false })
	useDeveloperSettingsStore.setState({ developerOptionsEnabled: false, prId: '' })
})

afterEach(async () => {
	await cleanup()
	stopRecordingPresses()
	for (const restore of restores.splice(0)) restore()
	useJellifyStore.getState().setUser(undefined)
	useAppSettingsStore.setState({ sendMetrics: false, reducedHaptics: false })
	useDeveloperSettingsStore.setState({ developerOptionsEnabled: false, prId: '' })
})

describe('Privacy & Developer settings', () => {
	it('opens from the settings hub with the privacy and developer rows', async () => {
		await openPrivacyDeveloper()
		for (const text of [
			'Privacy',
			'Send Analytics',
			'Learn more',
			'Reduce Haptics',
			'Reduce haptic feedback intensity',
			'Developer',
			'Developer Options',
			'Enable advanced developer features',
		]) {
			expect(hasText(text)).toBe(true)
		}
		expect(hasTestID('developer-options-switch')).toBe(true)
		expect(hasText('Enter PR ID')).toBe(false)
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	})

	it('Send Analytics drives sendMetrics and Reduce Haptics drives reducedHaptics', async () => {
		await openPrivacyDeveloper()
		press('', 0)
		await waitFor(() => expect(useAppSettingsStore.getState().sendMetrics).toBe(true))
		press('', 0)
		await waitFor(() => expect(useAppSettingsStore.getState().sendMetrics).toBe(false))
		press('', 1)
		await waitFor(() => expect(useAppSettingsStore.getState().reducedHaptics).toBe(true))
	})

	it('Learn more opens the Privacy Policy sheet and it closes again', async () => {
		await openPrivacyDeveloper()
		press('Learn more')
		resetPresses()
		await waitFor(() => expect(currentRouteName()).toBe('PrivacyPolicy'))
		for (const text of [
			'Jellify is equipped with GlitchTip for error tracking and reporting.',
			'This enables Jellify to collect and report issues automatically.',
			'This is entirely optional, off by default, and can be toggled at any time.',
		]) {
			await waitFor(() => expect(hasText(text)).toBe(true))
		}
		await waitFor(() => expect(hasPress('policy')).toBe(true))
		expect(hasPress('privacy ')).toBe(true)
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('PrivacyDeveloper'))
	})

	it('shows the PR input when developer options are on', async () => {
		await openPrivacyDeveloper()
		pressTestID('developer-options-switch')
		await waitFor(() =>
			expect(useDeveloperSettingsStore.getState().developerOptionsEnabled).toBe(true),
		)
		await waitFor(() => expect(hasText('Enter PR ID to test pull request builds')).toBe(true))
		expect(hasText('Current PR ID: 123')).toBe(false)
	})

	for (const invalid of ['', '0', '-3', '1.5', 'abc']) {
		it(`rejects the PR ID "${invalid}" with the error alert`, async () => {
			const alert = spyOn(Alert, 'alert').mockImplementation(() => {})
			const download = spyOn(OTAUpdateManager.prototype, 'downloadUpdate').mockImplementation(
				() => Promise.resolve(''),
			)
			restores.push(
				() => alert.mockRestore(),
				() => download.mockRestore(),
			)
			useDeveloperSettingsStore.setState({ developerOptionsEnabled: true })
			useDeveloperSettingsStore.setState({ prId: invalid })
			await openPrivacyDeveloper()
			await waitFor(() =>
				expect(hasText('Enter PR ID to test pull request builds')).toBe(true),
			)
			pressSubmitPr()
			await waitFor(() => expect(alert.mock.calls.length).toBe(1))
			expect(alert.mock.lastCall?.[0]).toBe('Error')
			expect(alert.mock.lastCall?.[1]).toBe('Please enter a valid PR ID (a positive integer)')
			expect(download.mock.calls.length).toBe(0)
		})
	}

	it('stores a valid PR ID and starts the download', async () => {
		const alert = spyOn(Alert, 'alert').mockImplementation(() => {})
		const download = spyOn(OTAUpdateManager.prototype, 'downloadUpdate').mockImplementation(
			() => Promise.reject(new Error('no update')),
		)
		restores.push(
			() => alert.mockRestore(),
			() => download.mockRestore(),
		)
		useDeveloperSettingsStore.setState({ developerOptionsEnabled: true, prId: ' 123 ' })
		await openPrivacyDeveloper()
		await waitFor(() => expect(hasText('Enter PR ID to test pull request builds')).toBe(true))
		pressSubmitPr()
		await waitFor(() => expect(download.mock.calls.length).toBe(1))
		expect(useDeveloperSettingsStore.getState().prId).toBe('123')
		await waitFor(() => expect(alert.mock.calls.length).toBe(1))
		expect(alert.mock.lastCall?.[0]).toBe('This PR build is not available')
	})

	it('pads the bottom of its content with the window safe area', async () => {
		await openSettingsRoute('PrivacyDeveloper')
		const { bottom } = recordedWindowInsets()
		expect(bottom).toBeGreaterThan(0)
		await waitFor(() =>
			expect(scrollContentBottomPaddings()).toContain(Math.max(bottom, 16) + 16),
		)
	})
})
