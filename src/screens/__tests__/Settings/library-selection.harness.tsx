import { afterEach, describe, expect, it, render, spyOn, waitFor } from 'nitro-ui-harness'
import { CommonActions } from '@react-navigation/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../../index'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import { queryClient } from '../../../api/client'
import { LibrariesQueryKey } from '../../../api/queries/libraries/keys'
import { QueryKeys } from '../../../enums/query-keys'
import { toast } from 'nitro-ui-toasts'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'
import {
	hasPress,
	hasTestID,
	press,
	recordPresses,
	hasText,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const musicLibraries = [
	{ Id: 'music-a', Name: 'Music', CollectionType: 'music', ImageTags: { Primary: 'tag-a' } },
	{ Id: 'music-b', Name: 'Audiobooks', CollectionType: 'music' },
]

const invalidatedKeys = [
	QueryKeys.InfiniteArtists,
	QueryKeys.InfiniteAlbums,
	QueryKeys.AllTracks,
	QueryKeys.AllAlbums,
	QueryKeys.AllArtists,
	QueryKeys.Playlists,
	QueryKeys.FavoritePlaylists,
	QueryKeys.FavoriteArtists,
	QueryKeys.FavoriteAlbums,
	QueryKeys.FavoriteTracks,
	QueryKeys.RecentlyPlayed,
	QueryKeys.RecentlyPlayedArtists,
	QueryKeys.FrequentArtists,
	QueryKeys.FrequentlyPlayed,
	QueryKeys.RecentlyAdded,
	QueryKeys.RefreshHome,
]

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function openLibrarySelection(library?: JellifyLibrary) {
	recordPresses()
	useJellifyStore.getState().setServer(undefined)
	useJellifyStore.getState().setUser(user)
	useJellifyStore.getState().setLibrary(library)
	const screenQueryClient = new QueryClient()
	screenQueryClient.setQueryData(LibrariesQueryKey(undefined, user), musicLibraries)
	await render(
		<QueryClientProvider client={screenQueryClient}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
	navigationRef.dispatch(CommonActions.navigate('SettingsTab'))
	await waitFor(() => expect(currentRouteName()).toBe('Settings'))
	navigationRef.dispatch(CommonActions.navigate('LibrarySelection'))
	await waitFor(() => expect(currentRouteName()).toBe('LibrarySelection'))
	await waitFor(() => expect(hasTestID('library_selection_screen')).toBe(true))
	await waitFor(() => expect(hasPress('Apply Changes')).toBe(true))
}

function spyOnEffects() {
	const show = spyOn(toast, 'show').mockImplementation(() => 'toast-1')
	const invalidate = spyOn(queryClient, 'invalidateQueries')
	return { toast: show, invalidate }
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setLibrary(undefined)
	useJellifyStore.getState().setUser(undefined)
})

describe('Select Library screen', () => {
	it('stores the picked library, refreshes library data and says so', async () => {
		await openLibrarySelection()
		const { toast, invalidate } = spyOnEffects()

		press('Music')
		await waitFor(() =>
			expect(hasText('Tap the selected library again for all libraries')).toBe(true),
		)
		press('Apply Changes')

		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		expect(useJellifyStore.getState().library).toEqual({
			musicLibraryId: 'music-a',
			musicLibraryName: 'Music',
			musicLibraryPrimaryImageId: 'tag-a',
		})
		expect(invalidate.mock.calls.map(([filters]) => filters)).toEqual(
			invalidatedKeys.map((key) => ({ queryKey: [key] })),
		)
		expect(toast).toHaveBeenCalledWith({
			title: 'Library changed',
			message: 'Now using Music',
			preset: 'success',
		})
	})

	it('goes back to all libraries when the selected library is deselected', async () => {
		await openLibrarySelection({ musicLibraryId: 'music-b', musicLibraryName: 'Audiobooks' })
		const { toast } = spyOnEffects()

		press('Audiobooks')
		await waitFor(() => expect(hasText('Showing music from all libraries')).toBe(true))
		press('Apply Changes')

		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		expect(useJellifyStore.getState().library).toBeUndefined()
		expect(toast).toHaveBeenCalledWith({
			title: 'Library changed',
			message: 'Now using all music libraries',
			preset: 'success',
		})
	})

	it('only goes back when the choice did not change', async () => {
		const library = { musicLibraryId: 'music-a', musicLibraryName: 'Music' }
		await openLibrarySelection(library)
		const { toast, invalidate } = spyOnEffects()

		press('Apply Changes')

		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		expect(useJellifyStore.getState().library).toEqual(library)
		expect(invalidate).not.toHaveBeenCalled()
		expect(toast).not.toHaveBeenCalled()
	})

	it('goes back without changes on cancel', async () => {
		await openLibrarySelection()
		const { toast } = spyOnEffects()

		press('Music')
		await waitFor(() =>
			expect(hasText('Tap the selected library again for all libraries')).toBe(true),
		)
		press('Cancel')

		await waitFor(() => expect(currentRouteName()).toBe('Settings'))
		expect(useJellifyStore.getState().library).toBeUndefined()
		expect(toast).not.toHaveBeenCalled()
	})
})
