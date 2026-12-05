import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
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
	useLibraryStore.setState({
		sortBy: { tracks: ItemSortBy.Name, albums: ItemSortBy.Name, artists: ItemSortBy.SortName },
		sortDescending: { tracks: false, albums: false, artists: false },
	})
})

async function openSheet(tab: 'Tracks' | 'Albums' | 'Artists') {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	navigationRef.dispatch(CommonActions.navigate('SortOptions', { currentTab: tab }))
	await waitFor(() => expect(currentRouteName()).toBe('SortOptions'))
}

describe('Sort sheet', () => {
	it('persists the fallback sort for Albums when opened with the default Name', async () => {
		await openSheet('Albums')
		await waitFor(() =>
			expect(useLibraryStore.getState().getSortBy('albums')).toBe(ItemSortBy.SortName),
		)
	})

	it('leaves the stored sort alone for Tracks', async () => {
		await openSheet('Tracks')
		expect(useLibraryStore.getState().getSortBy('tracks')).toBe(ItemSortBy.Name)
	})
})
