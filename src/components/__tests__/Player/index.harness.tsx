import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { TrackItem } from 'nitro-ui-player'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import PlayerScreen from '../../Player'
import { PlayerProvider, usePlayerContext } from '../../../providers/Player'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import usePlayerStore from '../../../stores/player'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasPress,
	hasText,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const SCREEN_HEIGHT = 800

const track = {
	id: 't1',
	title: 'Title',
	artist: 'Artist',
	album: 'Album',
	duration: 200,
	url: 'https://jellyfin.jellify.app/Audio/t1/stream',
	artwork: '',
	extraPayload: {
		item: JSON.stringify({ Id: 't1', AlbumId: 'album', Name: 'Title' }),
		sessionId: 's',
		mediaSourceInfo: '{}',
	},
} as unknown as TrackItem

const pages: (ViewRef | null)[] = [null, null]
let context: ReturnType<typeof usePlayerContext> | undefined

function Page({ index }: { index: number }) {
	const value = usePlayerContext()
	useEffect(() => {
		context = value
	})
	return (
		<View
			ref={(view) => {
				pages[index] = view
			}}
			layout={{ height: value.pageHeight }}
		/>
	)
}

const testQueryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

async function renderPages() {
	await render(
		<QueryClientProvider client={testQueryClient}>
			<ThemeProvider>
				<View layout={{ width: 400, height: SCREEN_HEIGHT }}>
					<PlayerProvider>
						<Page index={0} />
						<Page index={1} />
					</PlayerProvider>
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

async function renderPlayer() {
	await render(
		<QueryClientProvider client={testQueryClient}>
			<ThemeProvider>
				<View layout={{ width: 400, height: SCREEN_HEIGHT }}>
					<PlayerScreen />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

const topOf = (index: number) => pages[index]?.getFrameInWindow().y

beforeEach(() => {
	pages[0] = null
	pages[1] = null
	context = undefined
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	recordPresses()
})

afterEach(() => {
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	stopRecordingPresses()
})

describe('Player sheet', () => {
	it('opens and closes with isPlayerOpen', async () => {
		await renderPages()
		expect(pages[0]).toBe(null)
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(topOf(0)).toBeCloseTo(0, 0))
		expect(context?.pageHeight).toBeCloseTo(SCREEN_HEIGHT, 0)
		expect(pages[0]!.getFrame().height).toBeCloseTo(SCREEN_HEIGHT, 0)
		usePlayerStore.getState().setPlayerOpen(false)
		await waitFor(() => expect(pages[0]).toBe(null))
	})

	it('pages between the player and the queue', async () => {
		await renderPages()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(topOf(0)).toBeCloseTo(0, 0))
		expect(topOf(1)).toBeCloseTo(SCREEN_HEIGHT, 0)

		context!.scrollViewRef.current!.scrollTo({ x: 0, y: context!.pageHeight, animated: true })
		await waitFor(() => expect(topOf(1)).toBeCloseTo(0, 0))
		expect(topOf(0)).toBeCloseTo(-SCREEN_HEIGHT, 0)

		context!.scrollViewRef.current!.scrollTo({ y: 0 })
		await waitFor(() => expect(topOf(0)).toBeCloseTo(0, 0))
	})

	it('keeps the queue page inside the pager content, where touches reach it', async () => {
		await renderPages()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(topOf(0)).toBeCloseTo(0, 0))

		context!.scrollViewRef.current!.scrollTo({ y: context!.pageHeight, animated: false })
		await waitFor(() => expect(topOf(1)).toBeCloseTo(0, 0))

		const content = pages[1]!.parent!.getFrameInWindow()
		const queue = pages[1]!.getFrameInWindow()
		expect(queue.y).toBeGreaterThanOrEqual(content.y - 1)
		expect(queue.y + queue.height).toBeLessThanOrEqual(content.y + content.height + 1)
	})
})

describe('Player heading', () => {
	beforeEach(() => {
		usePlayerQueueStore.setState({ queue: [track], currentIndex: 0 })
	})

	it('shows Playing from and the queue name, and closes from the chevron', async () => {
		usePlayerQueueStore.setState({ queueRef: 'Recently Played' })
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasPress('Recently Played')).toBe(true))
		expect(hasText(i18n.t('player.playingFrom'))).toBe(true)
		pressTestID('player-close-button')
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
	})

	it('names an item queue after the item and falls back to Untitled', async () => {
		usePlayerQueueStore.setState({
			queueRef: { Id: 'a1', Name: 'Some Album', Type: BaseItemKind.MusicAlbum },
		})
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasPress('Some Album')).toBe(true))

		usePlayerQueueStore.setState({ queueRef: undefined })
		await waitFor(() => expect(hasPress(i18n.t('placeholders.untitled'))).toBe(true))
	})

	it('renders no player page without a current track', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await new Promise((resolve) => setTimeout(resolve, 500))
		expect(hasText(i18n.t('player.playingFrom'))).toBe(false)
	})
})
