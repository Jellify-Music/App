import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../screens'
import navigationRef from '../screens/navigation'
import useJellifyStore from '../stores/auth'
import { WithWindowSafeArea, recordedWindowFrame } from './support/window-insets'
import { FIXTURE_ADDRESS, FIXTURE_SERVER } from './support/swipe'
import {
	deadTouchBands,
	recordTouchTargets,
	stopRecordingTouchTargets,
	touchTargetRecognizers,
} from './support/touch-targets'

const MAX_DEAD_BAND = 5
const SETTINGS_ROUTES = [
	'Playback',
	'Appearance',
	'Gestures',
	'Account',
	'PrivacyDeveloper',
	'About',
]

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

beforeEach(() => {
	recordTouchTargets()
})

afterEach(() => {
	stopRecordingTouchTargets()
	useJellifyStore.getState().setUser(undefined)
})

async function signIn() {
	const auth = (await fetch(`${FIXTURE_SERVER}/Users/AuthenticateByName`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization:
				'MediaBrowser Client="Jellify", Device="touch-overflow", DeviceId="touch-overflow", Version="1.0"',
		},
		body: JSON.stringify({ Username: 'demo', Pw: '' }),
	}).then((response) => response.json())) as { AccessToken: string; User: { Id: string } }
	useJellifyStore.getState().setServer({
		url: FIXTURE_SERVER,
		address: FIXTURE_ADDRESS,
		publicSystemInfo: {},
	})
	useJellifyStore
		.getState()
		.setUser({ id: auth.User.Id, name: 'demo', accessToken: auth.AccessToken })
}

async function deadBandsOn(routes: readonly string[]) {
	await signIn()
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<WithWindowSafeArea>
				<Root />
			</WithWindowSafeArea>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	const dead: string[] = []
	for (const route of routes) {
		if (SETTINGS_ROUTES.includes(route)) {
			navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
			await sleep(1000)
		}
		navigationRef.dispatch(CommonActions.navigate(route))
		await sleep(3500)
		expect(touchTargetRecognizers().length).toBeGreaterThan(0)
		const window = recordedWindowFrame()
		const screen = {
			left: window.x,
			top: window.y,
			right: window.x + window.width,
			bottom: window.y + window.height,
		}
		for (const band of deadTouchBands(screen)) {
			const widest = Math.max(band.left, band.top, band.right, band.bottom)
			if (widest > MAX_DEAD_BAND) {
				const { left, top, right, bottom } = band.frame
				dead.push(
					`${route}: touch target ${[left, top, right, bottom].map((n) => n.toFixed(1)).join(',')} lies ${widest.toFixed(1)} pt outside its ancestors`,
				)
			}
		}
	}
	return dead
}

describe('touch targets inside their ancestors', () => {
	it('tab screens have no dead band', async () => {
		expect(await deadBandsOn(['HomeTab', 'LibraryTab', 'SearchTab', 'DiscoverTab'])).toEqual([])
	}, 60_000)

	it('settings screens have no dead band', async () => {
		expect(await deadBandsOn(['SettingsTab', ...SETTINGS_ROUTES])).toEqual([])
	}, 90_000)
})
