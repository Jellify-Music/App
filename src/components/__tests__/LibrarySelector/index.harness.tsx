import { afterEach, beforeEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { View } from 'nitro-ui-renderer'
import { BottomTabBarHeightContext } from 'nitro-ui-navigation'
import LibrarySelector from '../../LibrarySelector'
import '../../../i18n'
import useJellifyStore from '../../../stores/auth'
import { LibrariesQueryKey } from '../../../api/queries/libraries/keys'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'
import {
	hasPress,
	hasTestID,
	hasText,
	press,
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../__tests__/support/press'

/**
 * Selecting a music library is optional: the selected library acts as a filter,
 * and with no library selected Jellify queries every music library the user can access.
 */

const user = { id: 'user', name: 'demo', accessToken: 'token' }

// The libraries query only returns music libraries
const musicLibraries = [
	{ Id: 'music-a', Name: 'Music', CollectionType: 'music' },
	{ Id: 'music-b', Name: 'Audiobooks', CollectionType: 'music' },
]

const onLibrarySelected = fn()

async function renderLibrarySelector(
	libraries: { Id: string; Name: string; CollectionType: string }[] | null = musicLibraries,
	library?: JellifyLibrary,
	tabBarHeight?: number,
) {
	recordPresses()
	useJellifyStore.getState().setServer(undefined)
	useJellifyStore.getState().setUser(user)
	useJellifyStore.getState().setLibrary(library)
	const queryClient = new QueryClient()
	if (libraries) queryClient.setQueryData(LibrariesQueryKey(undefined, user), libraries)
	await render(
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<BottomTabBarHeightContext.Provider value={tabBarHeight}>
					<View layout={{ width: 400, height: 800 }}>
						<LibrarySelector
							onLibrarySelected={onLibrarySelected}
							onCancel={fn()}
							primaryButtonText="Let's Go!"
							primaryButtonIcon='guitar-electric'
							cancelButtonText='Cancel'
							cancelButtonIcon='chevron-left'
						/>
					</View>
				</BottomTabBarHeightContext.Provider>
			</ThemeProvider>
		</QueryClientProvider>,
	)
	await waitFor(() => expect(hasTestID('library_selection_screen')).toBe(true))
}

async function pressAndWaitForHint(text: string, hint: string) {
	await waitFor(() => expect(hasPress(text)).toBe(true))
	press(text)
	await waitFor(() => expect(hasText(hint)).toBe(true))
}

beforeEach(() => {
	onLibrarySelected.mockClear()
})

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setLibrary(undefined)
	useJellifyStore.getState().setUser(undefined)
})

describe('LibrarySelector', () => {
	it('shows a spinner while the libraries load', async () => {
		await renderLibrarySelector(null)

		expect(hasTestID('library_selection_loading')).toBe(true)
		expect(hasText('No music libraries found')).toBe(false)
	})

	it('says when there are no music libraries', async () => {
		await renderLibrarySelector([])

		expect(hasText('No music libraries found')).toBe(true)
		expect(hasText('Please create a music library in Jellyfin to continue')).toBe(true)
	})

	it('explains how to clear the selected library', async () => {
		await renderLibrarySelector(musicLibraries, {
			musicLibraryId: 'music-a',
			musicLibraryName: 'Music',
		})

		expect(hasText('Tap the selected library again for all libraries')).toBe(true)
	})

	it('leaves out the filter hint with one music library', async () => {
		await renderLibrarySelector(musicLibraries.slice(0, 1))

		expect(hasTestID('library_filter_hint')).toBe(false)
		expect(hasText('Only one music library is available')).toBe(true)
	})

	it('lists each music library', async () => {
		await renderLibrarySelector()

		expect(hasText('All Libraries')).toBe(false)
		expect(hasText('Music')).toBe(true)
		expect(hasText('Audiobooks')).toBe(true)
		expect(hasText('Select Music Library')).toBe(true)
	})

	it('uses all libraries when no library is set', async () => {
		await renderLibrarySelector()

		expect(hasText('Showing music from all libraries')).toBe(true)

		press("Let's Go!")

		expect(onLibrarySelected).toHaveBeenCalledWith(undefined)
	})

	it('passes along the music library the user picks', async () => {
		await renderLibrarySelector()

		await pressAndWaitForHint('Audiobooks', 'Tap the selected library again for all libraries')
		press("Let's Go!")

		expect(onLibrarySelected).toHaveBeenCalledWith(
			expect.objectContaining({ Id: 'music-b', Name: 'Audiobooks' }),
		)
	})

	it('uses all libraries when the selected library is deselected', async () => {
		await renderLibrarySelector(musicLibraries, {
			musicLibraryId: 'music-a',
			musicLibraryName: 'Music',
		})

		await pressAndWaitForHint('Music', 'Showing music from all libraries')
		press("Let's Go!")

		expect(onLibrarySelected).toHaveBeenCalledWith(undefined)
	})

	it('keeps the selected library selected', async () => {
		await renderLibrarySelector(musicLibraries, {
			musicLibraryId: 'music-a',
			musicLibraryName: 'Music',
		})

		await waitFor(() => expect(hasPress("Let's Go!")).toBe(true))
		press("Let's Go!")

		expect(onLibrarySelected).toHaveBeenCalledWith(expect.objectContaining({ Id: 'music-a' }))
	})

	it('scrolls a long list of libraries clear of the tab bar, keeping the heading and buttons on screen', async () => {
		// Settings sits under iOS's floating tab bar and miniplayer, which the tab bar height covers
		const tabBarHeight = 150
		const many = Array.from({ length: 30 }, (_, i) => ({
			Id: `music-${i}`,
			Name: `Library ${i}`,
			CollectionType: 'music',
		}))
		await renderLibrarySelector(many, undefined, tabBarHeight)

		await waitFor(() => expect(viewOfTestID('let_s_go_button')).toBeDefined())
		const screen = viewOfTestID('library_selection_screen')!.getFrameInWindow()
		const button = viewOfTestID('let_s_go_button')!.getFrameInWindow()
		const hint = viewOfTestID('library_filter_hint')!.getFrameInWindow()
		expect(button.y + button.height).toBeLessThanOrEqual(
			screen.y + screen.height - tabBarHeight + 0.5,
		)
		expect(hint.y).toBeGreaterThanOrEqual(screen.y)
	})

	it('cannot pick the only music library', async () => {
		await renderLibrarySelector(musicLibraries.slice(0, 1))

		await waitFor(() => expect(hasPress('Music')).toBe(true))
		press('Music')
		press("Let's Go!")

		expect(onLibrarySelected).toHaveBeenCalledWith(undefined)
	})
})
