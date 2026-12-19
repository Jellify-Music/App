import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { TrackItem } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import QueuedTrack from '../../../Queue/components/track'
import Track from '../../../Global/components/Track'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import useJellifyStore from '../../../../stores/auth'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { displayScale, upstreamRowPixels } from '../../../../__tests__/support/row-height'

const track: BaseItemDto = {
	Id: 'queued-1',
	Name: 'Secret Call',
	RunTimeTicks: 2_000_000_000,
	ArtistItems: [{ Name: 'Juniper Lane' }],
}

const item = {
	id: 'queued-1',
	title: 'Secret Call',
	artist: 'Juniper Lane',
	album: 'Bridges and Dreams',
	duration: 200,
	url: '',
	artwork: '',
	extraPayload: { item: JSON.stringify(track), sessionId: 's', mediaSourceInfo: '{}' },
} as unknown as TrackItem

async function heightOf(element: ReactNode) {
	let view: ViewRef | null = null
	const mounted = await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<View
					ref={(node) => {
						view = node
					}}
					layout={{ width: 400 }}>
					{element}
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	const { height } = view!.getFrame()
	await mounted.unmount()
	return height
}

beforeEach(() => {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	usePlayerQueueStore.setState({ queue: [item], currentIndex: 0, queueRef: 'Recently Played' })
})

afterEach(() => {
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
})

describe('Queue row', () => {
	it('is as tall as its track row, like upstream which gives it no height of its own', async () => {
		const queued = await heightOf(<QueuedTrack item={item} />)
		const trackRow = await heightOf(
			<Track track={track} index={0} queue='Recently Played' showArtwork isNested editing />,
		)
		expect(queued).toBeCloseTo(trackRow, 1)
		const upstream = upstreamRowPixels()
		if (upstream !== undefined) expect(Math.round(queued * displayScale)).toBe(upstream)
	})
})
