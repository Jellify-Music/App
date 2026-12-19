import { afterEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions, StackActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../..'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { getApi } from '../../../stores/auth/utils'
import { press, recordPresses, stopRecordingPresses } from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openLibrary() {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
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

	it('closes only the sheet after deleting, then calls onDelete', async () => {
		useJellifyStore.getState().setServer({
			url: 'http://127.0.0.1:8096',
			address: '127.0.0.1:8096',
			publicSystemInfo: {},
		})
		recordPresses()
		await openLibrary()
		const { defaults } = getApi()!.axiosInstance
		const adapter = defaults.adapter
		defaults.adapter = async (config) => ({
			data: undefined,
			status: 204,
			statusText: '',
			headers: {},
			config,
		})
		const onDelete = fn()
		const playlist = { Id: 'p1', Name: 'Road trip' }
		navigationRef.dispatch(CommonActions.navigate('HomeTab'))
		navigationRef.dispatch(StackActions.push('RecentPlaylists'))
		await waitFor(() => expect(currentRouteName()).toBe('RecentPlaylists'))
		navigationRef.dispatch(StackActions.push('DeletePlaylist', { playlist, onDelete }))
		await waitFor(() => expect(currentRouteName()).toBe('DeletePlaylist'))

		press('Delete')

		await waitFor(() => expect(onDelete).toHaveBeenCalledTimes(1))
		await waitFor(() => expect(currentRouteName()).toBe('RecentPlaylists'))
		defaults.adapter = adapter
		stopRecordingPresses()
		useJellifyStore.setState({ server: undefined })
	})
})
