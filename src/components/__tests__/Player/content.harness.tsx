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
import {
	hasTestID,
	propsOfType,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import { ResizableWindow, resizeWindow } from '../../../__tests__/support/window-resize'

const track = {
	id: 't1',
	title: 'Title',
	artist: 'Artist',
	album: 'Album',
	duration: 200,
	url: 'http://127.0.0.1:8096/Audio/t1/stream',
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
				<ResizableWindow size={{ width: 400, height: 800 }}>
					<PlayerContent />
				</ResizableWindow>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

type ArtworkProps = {
	layout?: { width?: unknown; height?: unknown }
	style?: { cornerRadius?: unknown }
}

function artworkSize() {
	const sizes = (propsOfType(View) as ArtworkProps[])
		.filter(
			({ layout, style }) =>
				typeof layout?.width === 'number' &&
				layout.width === layout.height &&
				style?.cornerRadius === Math.log(layout.width),
		)
		.map(({ layout }) => layout!.width as number)
	return sizes.at(-1)
}

beforeEach(() => {
	useJellifyStore.getState().setServer({
		url: 'http://127.0.0.1:8096',
		address: '127.0.0.1:8096',
		publicSystemInfo: {},
	})
	useJellifyStore.getState().setUser({ id: 'u1', name: 'demo', accessToken: 'tok' })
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

	it('sizes the artwork to the height left for it, and follows it when the window resizes', async () => {
		await renderContent()
		await waitFor(() => expect(artworkSize()).toBeCloseTo(800 * 0.67, 0))
		resizeWindow({ width: 800, height: 600 })
		await waitFor(() => expect(artworkSize()).toBeCloseTo(600 * 0.67, 0))
	})

	it('follows a container height that settles after mount without a window resize', async () => {
		await renderContent()
		resizeWindow({ width: 400, height: 600 }, { notify: false })
		await waitFor(() => expect(artworkSize()).toBeCloseTo(600 * 0.67, 0))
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
