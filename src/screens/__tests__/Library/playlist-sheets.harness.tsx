import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClientProvider } from '@tanstack/react-query'
import Root from '../..'
import { queryClient } from '../../../api/client'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openLibrary() {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={queryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Artists'))
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
})

describe('playlist sheets', () => {
	it('opens the Create Playlist sheet and dismisses it', async () => {
		await openLibrary()
		navigationRef.dispatch(CommonActions.navigate('AddPlaylist'))
		await waitFor(() => expect(currentRouteName()).toBe('AddPlaylist'))
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	})

	it('opens the Delete Playlist sheet with the playlist and dismisses it', async () => {
		await openLibrary()
		const playlist = { Id: 'p1', Name: 'Road trip' }
		navigationRef.dispatch(CommonActions.navigate('DeletePlaylist', { playlist }))
		await waitFor(() => expect(currentRouteName()).toBe('DeletePlaylist'))
		expect(navigationRef.getCurrentRoute()?.params).toEqual({ playlist })
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	})
})
