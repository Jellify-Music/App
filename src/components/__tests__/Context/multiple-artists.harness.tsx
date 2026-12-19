import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import MultipleArtistsSheet from '../../Context/multiple-artists'
import usePlayerStore from '../../../stores/player'
import useJellifyStore from '../../../stores/auth'
import navigationRef from '../../../screens/navigation'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasTestID,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const artists = [
	{ Id: 'artist-1', Name: 'Artist One' },
	{ Id: 'artist-2', Name: 'Artist Two' },
]

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const dispatched: unknown[] = []
const originalDispatch = navigationRef.dispatch

async function renderSheet() {
	await render(
		<ThemeProvider>
			<QueryClientProvider client={queryClient}>
				<View layout={{ width: 400, height: 800 }}>
					<MultipleArtistsSheet />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
}

beforeEach(() => {
	dispatched.length = 0
	navigationRef.dispatch = ((action: unknown) => {
		dispatched.push(action)
	}) as typeof navigationRef.dispatch
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	usePlayerStore.setState({ multipleArtists: undefined, isPlayerOpen: true })
	recordPresses()
})

afterEach(() => {
	navigationRef.dispatch = originalDispatch
	useJellifyStore.getState().setUser(undefined)
	queryClient.clear()
	usePlayerStore.setState({ multipleArtists: undefined, isPlayerOpen: false })
	stopRecordingPresses()
})

describe('Multiple artists sheet', () => {
	it('renders nothing until opened', async () => {
		await renderSheet()
		expect(hasTestID('item-row-artist-1')).toBe(false)
	})

	it('lists a row per artist', async () => {
		await renderSheet()
		usePlayerStore.getState().setMultipleArtists(artists)
		await waitFor(() => expect(hasTestID('item-row-artist-1')).toBe(true))
		expect(hasTestID('item-row-artist-2')).toBe(true)
	})

	it('closes the sheet and player and pushes the Artist screen on press', async () => {
		await renderSheet()
		usePlayerStore.getState().setMultipleArtists(artists)
		await waitFor(() => expect(hasTestID('item-row-artist-2')).toBe(true))
		pressTestID('item-row-artist-2')
		expect(usePlayerStore.getState().multipleArtists).toBeUndefined()
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
		expect(dispatched).toEqual([
			expect.objectContaining({
				type: 'PUSH',
				payload: { name: 'Artist', params: { artist: artists[1] } },
			}),
		])
	})
})
