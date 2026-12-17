import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import type { DownloadProgress } from 'nitro-ui-player'
import DownloadIndicator from '../../../../Global/components/DownloadIndicator'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import { ProgressContext, ProgressStore } from '../../../../../providers/DownloadProgress'

const progress = (trackId: string, state: DownloadProgress['state']): DownloadProgress => ({
	trackId,
	downloadId: `download-${trackId}`,
	bytesDownloaded: 50,
	totalBytes: 100,
	progress: 0.5,
	state,
})

async function mountRows(store: ProgressStore) {
	const frames: Record<string, ViewRef | null> = {}
	const holder = (id: string) => (node: ViewRef | null) => {
		frames[id] = node
	}
	await render(
		<ThemeProvider>
			<ProgressContext value={store}>
				<View layout={{ width: 360, alignItems: 'flex-start' }}>
					<View ref={holder('a')} layout={{ flexDirection: 'row' }}>
						<DownloadIndicator item={{ Id: 'a' }} size='4' isDownloaded={false} />
					</View>
					<View ref={holder('b')} layout={{ flexDirection: 'row' }}>
						<DownloadIndicator item={{ Id: 'b' }} size='4' isDownloaded={false} />
					</View>
				</View>
			</ProgressContext>
		</ThemeProvider>,
	)
	await waitFor(() => expect(frames.a).not.toBeNull())
	return (id: string) => frames[id]!.getFrame().width
}

describe('DownloadIndicator', () => {
	afterEach(cleanup)

	it('shows progress only on the downloading row and hides it once the download ends', async () => {
		const store = new ProgressStore()
		const width = await mountRows(store)
		expect(width('a')).toBe(0)
		expect(width('b')).toBe(0)

		store.set(new Map([['a', progress('a', 'downloading')]]))
		await waitFor(() => expect(width('a')).toBeGreaterThan(0))
		expect(width('b')).toBe(0)

		store.set(new Map())
		await waitFor(() => expect(width('a')).toBe(0))
		expect(width('b')).toBe(0)
	})

	it('ignores progress for a track that is not downloading', async () => {
		const store = new ProgressStore()
		const width = await mountRows(store)
		store.set(new Map([['a', progress('a', 'paused')]]))
		await new Promise((resolve) => setTimeout(resolve, 200))
		expect(width('a')).toBe(0)
	})
})
