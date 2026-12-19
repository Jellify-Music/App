import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import useLibraryStore from '../../../stores/library'
import { LibraryYearsQueryKey } from '../../../api/queries/years/keys'
import {
	hasPress,
	press,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openYearSelection(tab: 'Tracks' | 'Albums') {
	recordPresses()
	useJellifyStore.getState().setUser(user)
	const queryClient = new QueryClient()
	queryClient.setQueryData(LibraryYearsQueryKey(undefined, user.id), [1999, 2004, 2024])
	await render(
		<QueryClientProvider client={queryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	navigationRef.dispatch(CommonActions.navigate('YearSelection', { tab }))
	await waitFor(() => expect(currentRouteName()).toBe('YearSelection'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
	useLibraryStore.getState().setTracksFilters({ yearMin: undefined, yearMax: undefined })
	useLibraryStore.getState().setAlbumsFilters({ yearMin: undefined, yearMax: undefined })
})

describe('Year selection', () => {
	for (const tab of ['Tracks', 'Albums'] as const) {
		it(`opens for the ${tab} tab and closes again`, async () => {
			await openYearSelection(tab)
			expect(navigationRef.getCurrentRoute()?.params).toEqual({ tab })
			navigationRef.goBack()
			await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		})
	}

	it('renders with a stored range', async () => {
		useLibraryStore.getState().setAlbumsFilters({ yearMin: 1999, yearMax: 2024 })
		await openYearSelection('Albums')
		expect(currentRouteName()).toBe('YearSelection')
	})

	it('picks a minimum year in the picker and applies it to the albums filter', async () => {
		await openYearSelection('Albums')
		await waitFor(() => expect(hasPress('Any')).toBe(true))
		press('Any')
		resetPresses()
		await waitFor(() => expect(hasPress('2004')).toBe(true))
		press('2004')
		resetPresses()
		await waitFor(() => expect(hasPress('Apply')).toBe(true))
		press('Apply')
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		const { yearMin, yearMax } = useLibraryStore.getState().filters.albums
		expect(yearMin).toBe(2004)
		expect(yearMax).toBeUndefined()
	})
})
