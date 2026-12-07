import { afterEach, describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { queryClient } from '../../../api/client'
import { storage } from '../../../constants/storage'
import { spaceTokens } from '../../../theme/tokens'
import { canUseFormSheet } from '../../../utils/navigating/form-sheet'
import {
	hasText,
	hasTestID,
	pressTestID,
	propsOfType,
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../__tests__/support/press'
import {
	recordedWindowHeight,
	recordedWindowInsets,
	WithWindowSafeArea,
} from '../../../__tests__/support/window-insets'

const user = { id: 'user', name: 'demo', accessToken: 'token' }
const TITLE_LINE_HEIGHT = 26

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openSignOut() {
	recordPresses()
	useJellifyStore.getState().setServer(undefined)
	useJellifyStore.getState().setUser(user)
	useJellifyStore.getState().setLibrary({ musicLibraryId: 'music-a', musicLibraryName: 'Music' })
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<WithWindowSafeArea>
				<Root />
			</WithWindowSafeArea>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	navigationRef.dispatch(CommonActions.navigate('SignOut'))
	await waitFor(() => expect(currentRouteName()).toBe('SignOut'))
	await waitFor(() => expect(hasTestID('sign-out-button')).toBe(true))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setLibrary(undefined)
	useJellifyStore.getState().setUser(undefined)
})

describe('Sign out sheet', () => {
	it('shows the title and goes back on cancel without clearing', async () => {
		await openSignOut()
		expect(hasText('Sign out of Jellyfin?')).toBe(true)
		expect(hasTestID('sign-out-cancel-button')).toBe(true)

		pressTestID('sign-out-cancel-button')

		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		expect(useJellifyStore.getState().user).toEqual(user)
	})

	it('clears the stores and resets navigation to the server address screen', async () => {
		await openSignOut()
		storage.set('probe-key', 'probe')
		const clear = spyOn(queryClient, 'clear')

		pressTestID('sign-out-button')

		await waitFor(() => expect(currentRouteName()).toBe('ServerAddress'))
		await waitFor(() => expect(useJellifyStore.getState().user).toBeUndefined())
		expect(clear).toHaveBeenCalled()
		expect(useJellifyStore.getState().server).toBeUndefined()
		expect(useJellifyStore.getState().library).toBeUndefined()
		expect(storage.getString('probe-key')).toBeUndefined()
		const root = navigationRef.getRootState()
		expect(root?.routes[root.index]?.name).toBe('Login')
	})

	it("pads its content like upstream's SafeAreaView: by the window insets on Android, by its top and sides on iOS", async () => {
		await openSignOut()
		await waitFor(() => expect(viewOfTestID('sign-out-cancel-button')).toBeDefined())
		const cancel = viewOfTestID('sign-out-cancel-button')!
		await waitFor(() => expect(cancel.getFrame().height).toBeGreaterThan(0))
		const window = recordedWindowInsets()
		const formSheet = Platform.OS === 'android' && canUseFormSheet
		const padding =
			Platform.OS === 'ios'
				? { top: 0, right: 0, bottom: 0, left: 0 }
				: { ...window, bottom: formSheet ? 0 : window.bottom }
		expect(propsOfType(View).map((props) => props.layout)).toContainEqual({
			paddingTop: padding.top,
			paddingRight: padding.right,
			paddingBottom: padding.bottom,
			paddingLeft: padding.left,
		})
		if (formSheet) {
			const spaceBelow = () => {
				const frame = cancel.getFrameInWindow()
				return recordedWindowHeight() - frame.y - frame.height
			}
			await waitFor(() =>
				expect(spaceBelow()).toBeCloseTo(spaceTokens['4'] + window.bottom, 0),
			)
		} else if (Platform.OS === 'android') {
			expect(window.top).toBeGreaterThan(0)
			await waitFor(() =>
				expect(cancel.getFrameInWindow().y).toBeCloseTo(
					window.top + spaceTokens['4'] + TITLE_LINE_HEIGHT + spaceTokens['4'],
					0,
				),
			)
		}
	})
})
