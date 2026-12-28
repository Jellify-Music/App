import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../../screens'
import navigationRef from '../../../screens/navigation'
import useJellifyStore from '../../../stores/auth'
import useLibraryStore from '../../../stores/library'
import { recordPresses, stopRecordingPresses, viewOfTestID } from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function renderLibrary() {
	useJellifyStore.getState().setUser(user)
	recordPresses()
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('LibraryScreen'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
	useLibraryStore.getState().setArtistsFilters({ isFavorites: undefined })
})

describe('Library home', () => {
	it('opens on the section rows, without Radios when the server has no stations', async () => {
		await renderLibrary()
		for (const section of ['artists', 'albums', 'tracks', 'playlists', 'genres']) {
			await waitFor(() => expect(viewOfTestID(`library-nav-${section}`)).toBeDefined())
		}
		expect(viewOfTestID('library-nav-radios')).toBeUndefined()
	})

	it('pushes each section and returns to the rows', async () => {
		await renderLibrary()
		for (const section of ['Artists', 'Albums', 'LibraryTracks', 'Playlists', 'Genres']) {
			navigationRef.dispatch(CommonActions.navigate(section))
			await waitFor(() => expect(currentRouteName()).toBe(section))
			navigationRef.goBack()
			await waitFor(() => expect(currentRouteName()).toBe('LibraryScreen'))
		}
	})

	it('opens the sort sheet with the current section', async () => {
		await renderLibrary()
		navigationRef.dispatch(CommonActions.navigate('Artists'))
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		navigationRef.dispatch(CommonActions.navigate('SortOptions', { currentTab: 'Artists' }))
		await waitFor(() => expect(currentRouteName()).toBe('SortOptions'))
		expect(navigationRef.getCurrentRoute()?.params).toEqual({ currentTab: 'Artists' })
		navigationRef.goBack()
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	})
})
