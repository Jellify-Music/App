import { afterEach, describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { queryClient } from '../../../api/client'
import { storage } from '../../../constants/storage'
import {
	hasText,
	hasTestID,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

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
			<Root />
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
})
