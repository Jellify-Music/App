import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Track from '../../../../Global/components/Track'
import { resolveGlyph } from '../../../../../theme/icon-glyph'
import UserDataQueryKey from '../../../../../api/queries/user-data/keys'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import useJellifyStore from '../../../../../stores/auth'
import {
	hasTestID,
	hasText,
	resetPresses,
	mountedViews,
	recordPresses,
	stopRecordingPresses,
} from '../../../../../__tests__/support/press'

const track: BaseItemDto = {
	Id: 'track-flat',
	Name: 'Song',
	IndexNumber: 3,
	Album: 'Album',
	RunTimeTicks: 2_450_000_000,
	ArtistItems: [{ Name: 'Artist One' }],
	UserData: { Key: 'track-flat', IsFavorite: false, PlayCount: 4 },
}

const MOUNTED_VIEWS_LIMIT = 24

async function mountRow() {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<QueryClientProvider client={new QueryClient()}>
				<View
					ref={(node) => {
						view = node
					}}
					layout={{ width: 360, flexDirection: 'row' }}>
					<Track track={track} index={0} queue='Test' showArtwork />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
}

describe('Track row structure', () => {
	afterEach(async () => {
		stopRecordingPresses()
		await cleanup()
		useJellifyStore.getState().setUser(undefined)
	})

	it('mounts no swipe underlays or close overlay before a swipe', async () => {
		recordPresses()
		await mountRow()
		expect(hasTestID('quick-action-left-0')).toBe(false)
		expect(hasTestID('quick-action-left-1')).toBe(false)
	})

	it('mounts a flat set of native views for a resting row', async () => {
		recordPresses()
		await mountRow()
		expect(mountedViews().length).toBeLessThanOrEqual(MOUNTED_VIEWS_LIMIT)
	})
})

const other: BaseItemDto = {
	Id: 'track-other',
	Name: 'Other Song',
	IndexNumber: 9,
	Album: 'Other Album',
	RunTimeTicks: 1_830_000_000,
	ArtistItems: [{ Name: 'Artist Two' }],
	UserData: { Key: 'track-other', IsFavorite: false, PlayCount: 1 },
}

let setTrack: (next: BaseItemDto) => void = () => {}
const client = new QueryClient()

function Host({ showArtwork }: { showArtwork: boolean }) {
	const [current, setCurrent] = useState(track)
	setTrack = setCurrent
	return (
		<View layout={{ width: 360, flexDirection: 'row' }}>
			<Track track={current} index={0} queue='Test' showArtwork={showArtwork} />
		</View>
	)
}

async function mountHost(showArtwork: boolean) {
	useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
	recordPresses()
	await render(
		<ThemeProvider>
			<QueryClientProvider client={client}>
				<Host showArtwork={showArtwork} />
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(hasText('Song')).toBe(true))
}

describe('Track row recycling', () => {
	afterEach(async () => {
		stopRecordingPresses()
		await cleanup()
		client.clear()
		useJellifyStore.getState().setUser(undefined)
	})

	it('updates number, name, artist and run time in place when the row gets another track', async () => {
		await mountHost(false)
		expect(hasText('3')).toBe(true)
		const viewsBefore = mountedViews().length
		resetPresses()

		setTrack(other)
		await waitFor(() => expect(hasText('Other Song')).toBe(true))
		expect(hasText('9')).toBe(true)
		expect(hasText('Artist Two')).toBe(true)
		expect(hasText('3:03')).toBe(true)
		expect(mountedViews().length).toBeLessThanOrEqual(viewsBefore)
	})

	it('shows the heart when the favourite changes in the cache and removes it again', async () => {
		await mountHost(true)
		const heart = resolveGlyph('heart')
		resetPresses()
		expect(hasText(heart)).toBe(false)

		client.setQueryData(UserDataQueryKey({ id: 'user' } as never, track.Id), {
			IsFavorite: true,
		})
		await waitFor(() => expect(hasText(heart)).toBe(true))

		client.setQueryData(UserDataQueryKey({ id: 'user' } as never, track.Id), {
			IsFavorite: false,
		})
		await new Promise((resolve) => setTimeout(resolve, 900))
		resetPresses()
		client.setQueryData(UserDataQueryKey({ id: 'user' } as never, track.Id), {
			IsFavorite: true,
		})
		await waitFor(() => expect(hasText(heart)).toBe(true))
	})
})
