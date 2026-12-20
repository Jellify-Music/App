import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Alert } from 'app-alert'
import Root from '../../../../screens'
import navigationRef from '../../../../screens/navigation'
import useJellifyStore from '../../../../stores/auth'
import { StorageProvider } from '../../../../providers/Storage'
import {
	hasPress,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const rows = [
	['Appearance', 'Appearance'],
	['Gestures', 'Gestures'],
	['Playback', 'Playback'],
	['Storage', 'StorageManagement'],
	['Privacy & Developer', 'PrivacyDeveloper'],
	['About', 'About'],
] as const

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openHub() {
	recordPresses()
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<StorageProvider>
				<Root />
			</StorageProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

describe('Settings hub', () => {
	it('renders the profile card, the six rows in order and the Sign Out button', async () => {
		await openHub()
		await waitFor(() => expect(hasPress('Sign Out')).toBe(true))
		expect(hasPress('demoUnknown Server')).toBe(true)
		for (const [label] of rows) expect(hasPress(label)).toBe(true)
	})

	for (const [label, route] of rows) {
		it(`opens ${route} from the ${label} row and returns to the hub`, async () => {
			await openHub()
			await waitFor(() => expect(hasPress(label)).toBe(true))
			press(label)
			await waitFor(() => expect(currentRouteName()).toBe(route))
			navigationRef.goBack()
			await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		})
	}

	it('opens Account from the profile card', async () => {
		await openHub()
		await waitFor(() => expect(hasPress('demoUnknown Server')).toBe(true))
		press('demoUnknown Server')
		await waitFor(() => expect(currentRouteName()).toBe('Account'))
	})

	it('asks to sign out in a system alert and stays signed in on cancel', async () => {
		await openHub()
		await waitFor(() => expect(hasPress('Sign Out')).toBe(true))
		press('Sign Out')
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(0)
		await waitFor(() => expect(Alert.isPresented()).toBe(false))
		expect(currentRouteName()).toBe('Settings')
		expect(useJellifyStore.getState().user).toEqual(user)
	})

	it('signs out and resets to the server address screen on confirm', async () => {
		await openHub()
		await waitFor(() => expect(hasPress('Sign Out')).toBe(true))
		press('Sign Out')
		await waitFor(() => expect(Alert.isPresented()).toBe(true))
		Alert.pressButton(1)
		await waitFor(() => expect(currentRouteName()).toBe('ServerAddress'))
		await waitFor(() => expect(useJellifyStore.getState().user).toBeUndefined())
		const root = navigationRef.getRootState()
		expect(root?.routes[root.index]?.name).toBe('Login')
	})

	it('stays on the hub after rapid pushes and pops', async () => {
		await openHub()
		await waitFor(() => expect(hasPress('Gestures')).toBe(true))
		for (let i = 0; i < 3; i++) {
			press('Gestures')
			await waitFor(() => expect(currentRouteName()).toBe('Gestures'))
			navigationRef.goBack()
			await waitFor(() => expect(currentRouteName()).toBe('Settings'))
			await waitFor(() => expect(hasPress('Gestures')).toBe(true))
		}
	})
})
