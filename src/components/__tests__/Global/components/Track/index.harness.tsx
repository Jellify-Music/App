import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, cleanup, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { View, type ViewRef } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import Track, { type TrackProps } from '../../../../Global/components/Track'
import { networkStatusTypes } from '../../../../Network/internetConnectionWatcher'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import { useNetworkStore } from '../../../../../stores/network'
import { usePlayerQueueStore } from '../../../../../stores/player/queue'
import useJellifyStore from '../../../../../stores/auth'
import useContextSheetStore, { closeContextSheet } from '../../../../../stores/context'
import { hold, recordPresses, stopRecordingPresses } from '../../../../../__tests__/support/press'
import { displayScale, upstreamRowPixels } from '../../../../../__tests__/support/row-height'
import List from '../../../../Global/components/Lists/utils'
import { labelWithText } from '../../../../../__tests__/support/labels'

const track: BaseItemDto = {
	Id: 'track-1',
	Name: 'Song',
	IndexNumber: 3,
	Album: 'Album',
	RunTimeTicks: 2_450_000_000,
	ArtistItems: [{ Name: 'Artist One' }, { Name: 'Artist Two' }],
	UserData: { Key: 'track-1', IsFavorite: true, PlayCount: 4 },
}

async function rowOf(props: Partial<TrackProps> = {}, item: BaseItemDto = track) {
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
					<Track track={item} index={0} queue='Test' testID='track-item-0' {...props} />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	return view!
}

async function frameOf(props: Partial<TrackProps> = {}, item: BaseItemDto = track) {
	return (await rowOf(props, item)).getFrame()
}

async function queueChangesAfterHold(holdMs: number) {
	recordPresses()
	const row = await rowOf()
	const changes = fn()
	const unsubscribe = usePlayerQueueStore.subscribe(changes)
	await hold(row, holdMs)
	await new Promise((resolve) => setTimeout(resolve, 500))
	unsubscribe()
	stopRecordingPresses()
	return changes
}

describe('Track', () => {
	afterEach(async () => {
		await cleanup()
		useJellifyStore.getState().setUser(undefined)
		useNetworkStore.setState({ networkStatus: null })
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		closeContextSheet()
	})

	it('opens the context sheet on a long press without loading a new queue', async () => {
		const changes = await queueChangesAfterHold(800)
		expect(useContextSheetStore.getState().context?.item.Id).toBe('track-1')
		expect(changes).not.toHaveBeenCalled()
	})

	it('loads a new queue on a tap without opening the context sheet', async () => {
		const changes = await queueChangesAfterHold(100)
		expect(changes).toHaveBeenCalled()
		expect(useContextSheetStore.getState().context).toBeUndefined()
	})

	it('renders the index variant at full width', async () => {
		const frame = await frameOf()
		expect(frame.width).toBeCloseTo(360, 0)
		expect(frame.height).toBeGreaterThan(30)
	})

	it('renders the track number with tabular figures, like upstream', async () => {
		await rowOf()
		expect(labelWithText('3')?.tabularNumbers).toBe(true)
	})

	it('renders the artwork variant at least as tall as the artwork row', async () => {
		const frame = await frameOf({ showArtwork: true })
		expect(frame.height).toBeGreaterThanOrEqual(44 + 14)
	})

	if (Platform.OS === 'ios') {
		it("is as many pixels tall as upstream's row", async () => {
			expect(upstreamRowPixels()).toBeDefined()
			for (const showArtwork of [false, true]) {
				const frame = await frameOf({ showArtwork })
				expect(Math.round(frame.height * displayScale)).toBe(upstreamRowPixels()!)
			}
		})

		it("stacks rows in a list at upstream's pitch", async () => {
			useJellifyStore.getState().setUser({ id: 'user', name: 'demo', accessToken: 'token' })
			const rows: (ViewRef | null)[] = []
			const data = Array.from({ length: 11 }, (_, index) => ({
				...track,
				Id: `track-${index}`,
			}))
			await render(
				<ThemeProvider>
					<QueryClientProvider client={new QueryClient()}>
						<View layout={{ width: 360, height: 800 }}>
							<List
								data={data}
								renderItem={({ item, index }) => (
									<View
										ref={(node) => {
											rows[index] = node
										}}>
										<Track
											track={item}
											index={index}
											queue='Test'
											showArtwork
										/>
									</View>
								)}
							/>
						</View>
					</QueryClientProvider>
				</ThemeProvider>,
			)
			await waitFor(() => expect(rows[10]).toBeTruthy())
			const tops = rows.map((row) => Math.round(row!.getFrameInWindow().y * displayScale))
			expect(tops[10]! - tops[0]!).toBe(10 * upstreamRowPixels()!)
		})
	}

	it('renders every subtitle variant', async () => {
		for (const props of [
			{ sortingByAlbum: true },
			{ sortingByReleasedDate: true },
			{ sortingByPlayCount: true },
		]) {
			expect((await frameOf(props)).height).toBeGreaterThan(0)
		}
	})

	it('renders nested and editing rows without the swipeable wrapper', async () => {
		expect((await frameOf({ isNested: true })).height).toBeGreaterThan(0)
		expect((await frameOf({ editing: true })).height).toBeGreaterThan(0)
	})

	it('renders the playing track', async () => {
		usePlayerQueueStore.setState({
			queue: [{ id: 'track-1' } as never],
			currentIndex: 0,
		})
		expect((await frameOf()).height).toBeGreaterThan(0)
	})

	it('renders offline and an explicit track', async () => {
		useNetworkStore.setState({ networkStatus: networkStatusTypes.DISCONNECTED })
		const frame = await frameOf({}, { ...track, OfficialRating: 'TV-MA' })
		expect(frame.height).toBeGreaterThan(0)
	})
})
