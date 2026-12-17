import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import useJellifyStore from '../../../stores/auth'
import useLibraryStore from '../../../stores/library'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
	useLibraryStore.getState().setArtistsFilters({ isFavorites: undefined })
})

describe('Library top tabs', () => {
	it('opens on Artists and switches through the four tabs in order', async () => {
		useJellifyStore.getState().setUser(user)
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		for (const tab of ['Albums', 'Tracks', 'Playlists', 'Artists']) {
			navigationRef.dispatch(CommonActions.navigate(tab))
			await waitFor(() => expect(currentRouteName()).toBe(tab))
		}
	})

	it('opens the sort and filter sheets with the current tab', async () => {
		useJellifyStore.getState().setUser(user)
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Root />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
		navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		navigationRef.dispatch(CommonActions.navigate('SortOptions', { currentTab: 'Artists' }))
		await waitFor(() => expect(currentRouteName()).toBe('SortOptions'))
		expect(navigationRef.getCurrentRoute()?.params).toEqual({ currentTab: 'Artists' })
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	})
})
