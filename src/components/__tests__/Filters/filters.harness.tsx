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

async function openFilters(currentTab: 'Tracks' | 'Albums' | 'Artists') {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	navigationRef.dispatch(CommonActions.navigate('Filters', { currentTab }))
	await waitFor(() => expect(currentRouteName()).toBe('Filters'))
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
	useLibraryStore.getState().setTracksFilters({
		isFavorites: undefined,
		isDownloaded: false,
		isUnplayed: false,
		genreIds: undefined,
		yearMin: undefined,
		yearMax: undefined,
	})
})

describe('Filters sheet', () => {
	for (const tab of ['Tracks', 'Albums', 'Artists'] as const) {
		it(`opens for the ${tab} tab and closes again`, async () => {
			await openFilters(tab)
			expect(navigationRef.getCurrentRoute()?.params).toEqual({ currentTab: tab })
			navigationRef.goBack()
			await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		})
	}

	it('renders with genres and a year range already stored', async () => {
		useLibraryStore.getState().setTracksFilters({ genreIds: ['a', 'b'], yearMin: 1990 })
		await openFilters('Tracks')
		expect(currentRouteName()).toBe('Filters')
	})
})
