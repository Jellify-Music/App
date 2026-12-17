import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import useJellifyStore from '../../../stores/auth'
import { displayScale } from '../../../__tests__/support/row-height'
import { recordPresses, stopRecordingPresses, viewOfTestID } from '../../../__tests__/support/press'
import { deviceServer } from '../../../__tests__/support/device-server'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

/** Rows above the top tabs that the header's box shadow covers, in device pixels. */
const SHADOW_ROWS = 16

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

function settle() {
	return new Promise((resolve) => setTimeout(resolve, 1000))
}

async function columnAboveTabs() {
	const tab = viewOfTestID('library-artists-tab-button')!.getFrameInWindow()
	const x = Math.round((tab.x + tab.width / 2) * displayScale)
	const top = Math.round(tab.y * displayScale)
	const response = await deviceServer(`/screen-column/${x}/${top - SHADOW_ROWS}/${top - 1}`)
	expect(response.ok).toBe(true)
	return (await response.json()) as string[]
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

describe('Library top tabs on Android', () => {
	it("draws the header's shadow again after another tab was shown", async () => {
		useJellifyStore.getState().setUser(user)
		recordPresses()
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		await waitFor(() => expect(viewOfTestID('library-artists-tab-button')).toBeDefined())
		await settle()
		const shown = await columnAboveTabs()
		expect(shown.at(-1)).not.toBe(shown[0])

		navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		await settle()
		navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		await settle()
		expect(await columnAboveTabs()).toEqual(shown)
	}, 30000)
})
