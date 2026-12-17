import type { TrackItem } from 'nitro-ui-player'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import MiniPlayerProgress from '../../Miniplayer/progress'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { usePlayerPlaybackStore } from '../../../stores/player/playback'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { recordViewRefs } from '../../../__tests__/support/view-refs'
import { ResizableWindow, resizeWindow } from '../../../__tests__/support/window-resize'

const track = {
	id: 't1',
	title: 'Title',
	artist: 'Artist',
	album: 'Album',
	duration: 200,
	url: 'http://127.0.0.1:8096/Audio/t1/stream',
	artwork: '',
} as unknown as TrackItem

let fills: ReturnType<typeof recordViewRefs>

beforeEach(() => {
	usePlayerQueueStore.setState({ queue: [track], currentIndex: 0, queueRef: undefined })
	usePlayerPlaybackStore.getState().setPosition(100)
	fills = recordViewRefs(
		({ layout, style }) =>
			(layout as { height?: unknown } | undefined)?.height === '100%' &&
			(style as { cornerRadius?: unknown } | undefined)?.cornerRadius === 8,
	)
})

afterEach(() => {
	fills.stop()
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerPlaybackStore.getState().setPosition(0)
})

describe('MiniPlayerProgress', () => {
	it('keeps the fill at the playback position when the window resizes', async () => {
		await render(
			<ThemeProvider>
				<ResizableWindow size={{ width: 400, height: 100 }}>
					<MiniPlayerProgress />
				</ResizableWindow>
			</ThemeProvider>,
		)
		const fill = () => fills.views[0]!
		await waitFor(() => expect(fill().translation.x).toBeCloseTo(-200, 0), { timeout: 3000 })
		resizeWindow({ width: 800, height: 100 })
		await waitFor(() => expect(fill().translation.x).toBeCloseTo(-400, 0), { timeout: 3000 })
	})
})
