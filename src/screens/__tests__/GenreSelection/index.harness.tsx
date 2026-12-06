import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import useLibraryStore from '../../../stores/library'
import { GenresQueryKey } from '../../../api/queries/genre/keys'
import {
	hasPress,
	press,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const genres = [
	{ Id: 'g-ambient', Name: 'Ambient', SongCount: 3 },
	{ Id: 'g-rock', Name: 'Rock', SongCount: 12 },
	{ Id: 'g-80s', Name: '80s Pop', SongCount: 5 },
]

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openGenreSelection() {
	recordPresses()
	useJellifyStore.getState().setUser(user)
	const queryClient = new QueryClient()
	queryClient.setQueryData(GenresQueryKey(undefined, user.id), {
		pages: [genres],
		pageParams: [0],
	})
	await render(
		<QueryClientProvider client={queryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('LibraryTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	navigationRef.dispatch(CommonActions.navigate('GenreSelection'))
	await waitFor(() => expect(currentRouteName()).toBe('GenreSelection'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
	useLibraryStore.getState().setTracksFilters({ genreIds: undefined, isDownloaded: undefined })
})

describe('Genre selection', () => {
	it('opens and closes again with Cancel', async () => {
		await openGenreSelection()
		await waitFor(() => expect(hasPress('Cancel')).toBe(true))
		press('Cancel')
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
	})

	it('selects a genre and applies it to the tracks filter', async () => {
		await openGenreSelection()
		await waitFor(() => expect(hasPress('Rock12 tracks')).toBe(true))
		press('Rock12 tracks')
		resetPresses()
		await waitFor(() => expect(hasPress('Apply')).toBe(true))
		press('Apply')
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		const { genreIds, isDownloaded } = useLibraryStore.getState().filters.tracks
		expect(genreIds).toEqual(['g-rock'])
		expect(isDownloaded).toBe(false)
	})

	it('selects every loaded genre with Select all', async () => {
		await openGenreSelection()
		await waitFor(() => expect(hasPress('Select all3 genres')).toBe(true))
		press('Select all3 genres')
		resetPresses()
		await waitFor(() => expect(hasPress('Apply')).toBe(true))
		press('Apply')
		await waitFor(() => expect(currentRouteName()).toBe('Artists'))
		expect(useLibraryStore.getState().filters.tracks.genreIds?.toSorted()).toEqual([
			'g-80s',
			'g-ambient',
			'g-rock',
		])
	})

	it('clears the stored selection immediately and keeps the modal open', async () => {
		useLibraryStore.getState().setTracksFilters({ genreIds: ['g-rock'] })
		await openGenreSelection()
		await waitFor(() => expect(hasPress('Clear')).toBe(true))
		press('Clear')
		expect(useLibraryStore.getState().filters.tracks.genreIds).toBeUndefined()
		expect(currentRouteName()).toBe('GenreSelection')
	})
})
