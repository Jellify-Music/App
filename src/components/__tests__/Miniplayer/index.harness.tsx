import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { TrackItem } from 'nitro-ui-player'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import Miniplayer from '../../Miniplayer'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import usePlayerStore from '../../../stores/player'
import useJellifyStore from '../../../stores/auth'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasPress,
	recognizersOf,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import { recordViewRefs } from '../../../__tests__/support/view-refs'

const SENTINEL_HEIGHT = 10

type Handler = (recognizer: unknown, view: ViewRef) => void

const track = (id: string, title: string | undefined, artist: string | undefined) =>
	({
		id,
		title,
		artist,
		album: 'Album',
		duration: 200,
		url: `http://127.0.0.1:8096/Audio/${id}/stream`,
		artwork: '',
		extraPayload: {
			item: JSON.stringify({ Id: id, AlbumId: 'album', Name: title }),
			sessionId: 's',
			mediaSourceInfo: '{}',
		},
	}) as unknown as TrackItem

let column: ViewRef | null = null

const miniplayer = (client: QueryClient) => (
	<QueryClientProvider client={client}>
		<ThemeProvider>
			<View layout={{ width: 400, height: 800, justifyContent: 'flex-end' }}>
				<View
					ref={(view) => {
						column = view
					}}>
					<Miniplayer />
					<View layout={{ height: SENTINEL_HEIGHT }} />
				</View>
			</View>
		</ThemeProvider>
	</QueryClientProvider>
)

async function renderMiniplayer() {
	column = null
	await render(miniplayer(new QueryClient()))
	await waitFor(() => expect(column?.getFrame().height ?? 0).toBeGreaterThan(0))
	return column!
}

/**
 * Drives the bar's press area, the textless pressable rendered after the play/pause icon:
 * a native tap on iOS, a zero-duration long press on Android.
 */
function pressBar(view: ViewRef) {
	const [, pressArea] = recognizersOf('') as unknown as {
		onTap?: Handler
		onLongPress?: Handler
	}[]
	if (!pressArea) throw new Error('No press area recognizer')
	if (pressArea.onTap) return pressArea.onTap(pressArea, view)
	pressArea.onLongPress?.({ state: GestureRecognizerState.Began }, view)
	pressArea.onLongPress?.({ state: GestureRecognizerState.Ended }, view)
}

beforeEach(() => {
	useJellifyStore.getState().setServer({
		url: 'http://127.0.0.1:8096',
		address: '127.0.0.1:8096',
		publicSystemInfo: {},
	})
	useJellifyStore.getState().setUser({ id: 'u1', name: 'demo', accessToken: 'tok' })
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	recordPresses()
})

afterEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined })
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	stopRecordingPresses()
})

describe('Miniplayer', () => {
	it('renders nothing without a current track', async () => {
		const view = await renderMiniplayer()
		expect(view.getFrame().height).toBeCloseTo(SENTINEL_HEIGHT, 0)
	})

	it('shows the title and artist and opens the player on press', async () => {
		usePlayerQueueStore.setState({ queue: [track('t1', 'Title', 'Artist')], currentIndex: 0 })
		const view = await renderMiniplayer()
		await waitFor(() => expect(hasPress('TitleArtist')).toBe(true))
		await waitFor(() => expect(view.getFrame().height).toBeGreaterThan(SENTINEL_HEIGHT))
		expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
		pressBar(view)
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
	})

	it('falls back to Nothing Playing and Unknown Artist', async () => {
		usePlayerQueueStore.setState({
			queue: [track('t2', undefined, undefined)],
			currentIndex: 0,
		})
		await renderMiniplayer()
		const fallback = `${i18n.t('player.nothingPlaying')}${i18n.t('placeholders.unknownArtist')}`
		await waitFor(() => expect(hasPress(fallback)).toBe(true))
	})

	it('slides in once, not again when it re-renders', async () => {
		let slides = 0
		const recorder = recordViewRefs(
			({ layout, style }) => layout === undefined && style === undefined,
			(view) =>
				new Proxy(view, {
					get(target, key) {
						if (key === 'setTranslation')
							return (x: number, y: number, z: number) => {
								if (y > 0) slides += 1
								target.setTranslation(x, y, z)
							}
						const value = Reflect.get(target, key, target) as unknown
						return typeof value === 'function'
							? (value as (...args: unknown[]) => unknown).bind(target)
							: value
					},
				}),
		)
		try {
			usePlayerQueueStore.setState({
				queue: [track('t1', 'Title', 'Artist')],
				currentIndex: 0,
			})
			const client = new QueryClient()
			const { rerender } = await render(miniplayer(client))
			await waitFor(() => expect(slides).toBe(1))
			// The tab bar renders its accessory again on every tab switch
			for (let i = 0; i < 3; i++) await rerender(miniplayer(client))
			expect(slides).toBe(1)
		} finally {
			recorder.stop()
		}
	})
})
