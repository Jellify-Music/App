import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClientProvider } from '@tanstack/react-query'
import { View, type ViewRef } from 'nitro-ui-renderer'
import Controls from '../../../Player/components/controls'
import Footer from '../../../Player/components/footer'
import { PlayerProvider, usePlayerContext } from '../../../../providers/Player'
import { queryClient } from '../../../../api/client'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import usePlayerStore from '../../../../stores/player'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import {
	hasTestID,
	press,
	pressTestID,
	recognizerOf,
	recordPresses,
	stopRecordingPresses,
} from '../../../../__tests__/support/press'

const SCREEN_HEIGHT = 800

function pressIcon(index: number) {
	const pressable: number[] = []
	for (let i = 0; ; i++) {
		try {
			if (typeof recognizerOf('', i).onLongPress === 'function') pressable.push(i)
		} catch {
			break
		}
	}
	press('', pressable[index]!)
}

let context: ReturnType<typeof usePlayerContext> | undefined
let queuePage: ViewRef | null = null

function FooterPage() {
	const value = usePlayerContext()
	useEffect(() => {
		context = value
	})
	return (
		<View layout={{ height: value.pageHeight }}>
			<Footer />
		</View>
	)
}

beforeEach(() => {
	context = undefined
	queuePage = null
	usePlayerQueueStore.setState({ repeatMode: 'off', shuffled: false })
	usePlayerStore.setState({ displayLyrics: false })
	recordPresses()
})

afterEach(() => {
	usePlayerStore.getState().setPlayerOpen(false)
	usePlayerStore.setState({ displayLyrics: false })
	stopRecordingPresses()
})

describe('Player controls', () => {
	it('renders the control testIDs and cycles the repeat mode', async () => {
		await render(
			<ThemeProvider>
				<Controls />
			</ThemeProvider>,
		)
		await waitFor(() => expect(hasTestID('previous-button-test-id')).toBe(true))
		expect(hasTestID('skip-button-test-id')).toBe(true)
		expect(hasTestID('play-button-test-id')).toBe(true)

		press('', 4)
		expect(usePlayerQueueStore.getState().repeatMode).toBe('Playlist')
		press('', 4)
		expect(usePlayerQueueStore.getState().repeatMode).toBe('track')
		press('', 4)
		expect(usePlayerQueueStore.getState().repeatMode).toBe('off')
	})

	it('presses the play button', async () => {
		await render(
			<ThemeProvider>
				<Controls />
			</ThemeProvider>,
		)
		await waitFor(() => expect(hasTestID('play-button-test-id')).toBe(true))
		pressTestID('play-button-test-id')
	})
})

describe('Player footer', () => {
	async function renderFooter() {
		await render(
			<ThemeProvider>
				<QueryClientProvider client={queryClient}>
					<View layout={{ width: 400, height: SCREEN_HEIGHT }}>
						<PlayerProvider>
							<FooterPage />
							<View
								ref={(view) => {
									queuePage = view
								}}
								layout={{ height: SCREEN_HEIGHT }}
							/>
						</PlayerProvider>
					</View>
				</QueryClientProvider>
			</ThemeProvider>,
		)
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasTestID('queue-button-test-id')).toBe(true))
	}

	it('scrolls the pager to the queue page from the queue button', async () => {
		await renderFooter()
		await waitFor(() => expect(context?.pageHeight).toBeCloseTo(SCREEN_HEIGHT, 0))
		pressIcon(0)
		await waitFor(() => expect(queuePage?.getFrameInWindow().y).toBeCloseTo(0, 0))
	})

	it('toggles displayLyrics from the lyrics button once lyrics are on', async () => {
		usePlayerStore.setState({ displayLyrics: true })
		await renderFooter()
		pressIcon(1)
		expect(usePlayerStore.getState().displayLyrics).toBe(false)
	})
})
