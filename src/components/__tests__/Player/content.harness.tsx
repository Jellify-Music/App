import type { TrackItem } from 'nitro-ui-player'
import {
	afterEach,
	beforeEach,
	cleanup,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../../../api/client'
import PlayerContent from '../../Player/components/content'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import usePlayerStore from '../../../stores/player'
import useJellifyStore from '../../../stores/auth'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { hasTestID, recordPresses, stopRecordingPresses } from '../../../__tests__/support/press'

const track = {
	id: 't1',
	title: 'Title',
	artist: 'Artist',
	album: 'Album',
	duration: 200,
	url: 'https://jellyfin.jellify.app/Audio/t1/stream',
	artwork: '',
	extraPayload: {
		item: JSON.stringify({
			Id: 't1',
			AlbumId: 'album',
			Name: 'Title',
			ImageTags: { Primary: 'tag' },
		}),
		sessionId: 's',
		mediaSourceInfo: '{}',
	},
} as unknown as TrackItem

async function renderContent() {
	await render(
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<View layout={{ width: 400, height: 800 }}>
					<PlayerContent />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

beforeEach(() => {
	useJellifyStore.getState().setServer({
		url: 'https://jellyfin.jellify.app',
		address: 'jellyfin.jellify.app',
		publicSystemInfo: {},
	})
	useJellifyStore.getState().setUser({ id: 'u1', name: 'jerry', accessToken: 'tok' })
	usePlayerQueueStore.setState({ queue: [track], currentIndex: 0, queueRef: undefined })
	usePlayerStore.getState().setDisplayLyrics(false)
	recordPresses()
})

afterEach(async () => {
	await cleanup()
	useJellifyStore.setState({ server: undefined, user: undefined })
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerStore.getState().setDisplayLyrics(false)
	stopRecordingPresses()
})

describe('PlayerContent', () => {
	it('shows the artwork of the current track', async () => {
		await renderContent()
		await waitFor(() => expect(hasTestID('player-image-test-id')).toBe(true))
	})

	it('shows no artwork without a track', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
		await renderContent()
		await new Promise((resolve) => setTimeout(resolve, 300))
		expect(hasTestID('player-image-test-id')).toBe(false)
	})

	it('hides the artwork while lyrics are displayed', async () => {
		usePlayerStore.getState().setDisplayLyrics(true)
		await renderContent()
		await new Promise((resolve) => setTimeout(resolve, 300))
		expect(hasTestID('player-image-test-id')).toBe(false)
	})
})
