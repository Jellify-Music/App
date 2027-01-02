import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { TrackItem } from 'nitro-ui-player'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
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
import { Platform } from 'nitro-ui-core'
import { View, type LongPressGestureRecognizer, type ViewRef } from 'nitro-ui-renderer'
import navigationRef from '../../../screens/navigation'
import PlayerScreen from '../../Player'
import { PlayerProvider, usePlayerContext } from '../../../providers/Player'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import usePlayerStore, { useIsPlayerOpen } from '../../../stores/player'
import useJellifyStore from '../../../stores/auth'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { SLIDER_HIT_SLOP } from '../../Global/components/slider'
import { artworkFrames } from '../../../__tests__/support/artwork'
import {
	hasPress,
	hasText,
	press,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'
import {
	recordTouchTargets,
	stopRecordingTouchTargets,
	touchTargetOf,
	touchTargetRecognizers,
	touchTargetsAt,
} from '../../../__tests__/support/touch-targets'
import { recordViewRefs } from '../../../__tests__/support/view-refs'
import { ResizableWindow, resizeWindow } from '../../../__tests__/support/window-resize'
import { ICON_HIT_SLOP } from '../../Global/components/icon'

const SCREEN_HEIGHT = 800

const track = {
	id: 't1',
	title: 'Title',
	artist: 'Artist',
	album: 'Album',
	duration: 200,
	url: 'http://127.0.0.1:8096/Audio/t1/stream',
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
			layout={{ flex: 1 }}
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

/** Drops the reads `useMeasureOnLayout` and the pager schedule, as when they all run before the new layout. */
function dropMeasurements() {
	const original = globalThis.setTimeout
	globalThis.setTimeout = ((callback: () => void, delay?: number, ...args: unknown[]) =>
		['read', 'measure'].includes(callback.name)
			? 0
			: original(callback, delay, ...args)) as typeof setTimeout
	return () => {
		globalThis.setTimeout = original
	}
}

const topOf = (index: number) => pages[index]?.getFrameInWindow().y

/** A cold first open on an Android emulator can take several seconds to settle. */
const SHEET_SETTLED = { timeout: 10_000 }

/** Waits for the view `find` returns to lie on screen and stop moving with the opening sheet. */
async function settled(find: () => ViewRef | undefined) {
	let view: ViewRef | undefined
	let previous: string | undefined
	await waitFor(() => {
		view = find()
		const frame = view?.getFrameInWindow()
		const current =
			frame && `${view!.layoutNodePtr} ${frame.x} ${frame.y} ${frame.width} ${frame.height}`
		const last = previous
		previous = current
		expect(frame !== undefined && frame.y + frame.height <= SCREEN_HEIGHT).toBe(true)
		expect(current).toBe(last)
	}, SHEET_SETTLED)
	return view!
}

beforeEach(() => {
	pages[0] = null
	pages[1] = null
	context = undefined
	useJellifyStore.getState().setServer({
		url: 'http://127.0.0.1:8096',
		address: '127.0.0.1:8096',
		publicSystemInfo: {},
	})
	useJellifyStore.getState().setUser({ id: 'u1', name: 'demo', accessToken: 'tok' })
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	recordPresses()
})

afterEach(async () => {
	await cleanup()
	useJellifyStore.setState({ server: undefined, user: undefined })
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	stopRecordingPresses()
})

describe('Player pages', () => {
	it('fills the sheet with the player page', async () => {
		await renderPages()
		await waitFor(() => {
			expect(topOf(0)).toBeCloseTo(0, 0)
			expect(pages[0]!.getFrame().height).toBeCloseTo(SCREEN_HEIGHT, 0)
			expect(context?.pageHeight).toBeCloseTo(SCREEN_HEIGHT, 0)
		}, SHEET_SETTLED)
	})

	it('pages between the player and the queue', async () => {
		await renderPages()
		await waitFor(
			() => expect(context?.pageHeight).toBeCloseTo(SCREEN_HEIGHT, 0),
			SHEET_SETTLED,
		)
		expect(topOf(0)).toBeCloseTo(0, 0)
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
		await waitFor(() => {
			expect(topOf(0)).toBeCloseTo(0, 0)
			expect(context?.pageHeight).toBeCloseTo(SCREEN_HEIGHT, 0)
		}, SHEET_SETTLED)

		context!.scrollViewRef.current!.scrollTo({ y: context!.pageHeight, animated: false })
		await waitFor(() => expect(topOf(1)).toBeCloseTo(0, 0))

		const content = pages[1]!.parent!.parent!.getFrameInWindow()
		const queue = pages[1]!.getFrameInWindow()
		expect(queue.y).toBeGreaterThanOrEqual(content.y - 1)
		expect(queue.y + queue.height).toBeLessThanOrEqual(content.y + content.height + 1)
	})
})

/** Shrinks the window soon after mounting, as an iPad does when it presents the sheet. */
function ShrinksOnMount({ onShrink }: { onShrink: () => void }) {
	useEffect(() => {
		const timer = setTimeout(() => {
			onShrink()
			resizeWindow({ width: 400, height: 800 })
		}, 30)
		return () => clearTimeout(timer)
	}, [])
	return null
}

describe('Player artwork', () => {
	it('stays hidden until the sheet has its final size', async () => {
		usePlayerQueueStore.setState({ queue: [track], currentIndex: 0, queueRef: undefined })
		let beforeShrink: ReturnType<typeof artworkFrames>
		await render(
			<QueryClientProvider client={testQueryClient}>
				<ThemeProvider>
					<ResizableWindow size={{ width: 400, height: 1000 }}>
						<PlayerScreen />
						<ShrinksOnMount
							onShrink={() => {
								beforeShrink = artworkFrames()
							}}
						/>
					</ResizableWindow>
				</ThemeProvider>
			</QueryClientProvider>,
		)
		let firstShown = 0
		await waitFor(() => {
			const { artwork, opacity } = artworkFrames()!
			expect(opacity).toBe(1)
			firstShown ||= artwork.height
		}, SHEET_SETTLED)
		await new Promise((resolve) => setTimeout(resolve, 500))
		const settledHeight = artworkFrames()!.artwork.height

		expect(beforeShrink!.opacity).toBe(0)
		expect(beforeShrink!.artwork.height).toBeGreaterThan(settledHeight + 100)
		expect(firstShown).toBeCloseTo(settledHeight, 0)
	})

	it('fits its space when the sheet settles smaller and no measurement follows', async () => {
		usePlayerQueueStore.setState({ queue: [track], currentIndex: 0, queueRef: undefined })
		await render(
			<QueryClientProvider client={testQueryClient}>
				<ThemeProvider>
					<ResizableWindow size={{ width: 400, height: 1000 }}>
						<PlayerScreen />
					</ResizableWindow>
				</ThemeProvider>
			</QueryClientProvider>,
		)
		let before = 0
		await waitFor(() => {
			const last = before
			before = artworkFrames()?.artwork.height ?? 0
			expect(before).toBeGreaterThan(200)
			expect(before).toBe(last)
		}, SHEET_SETTLED)

		const restore = dropMeasurements()
		try {
			// Let the pager's last scheduled read run
			await new Promise((resolve) => setTimeout(resolve, 200))
			resizeWindow({ width: 400, height: 800 }, { notify: false })
			await waitFor(() => {
				const { artwork, space } = artworkFrames()!
				expect(space.height).toBeLessThan(before - 100)
				expect(artwork.height).toBeCloseTo(space.height, 0)
				expect(artwork.width).toBeCloseTo(artwork.height, 0)
			})
		} finally {
			restore()
		}
	})
})

describe('Player with the last track of a long queue playing', () => {
	beforeEach(() => {
		usePlayerQueueStore.setState({
			queue: Array.from({ length: 16 }, (_, index) => ({
				...track,
				id: `t${index}`,
				title: `Title ${index}`,
			})),
			currentIndex: 15,
			queueRef: 'Recently Played',
		})
	})

	it('opens while the queue scrolls to the current track', async () => {
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasPress('Recently Played')).toBe(true), SHEET_SETTLED)
		await new Promise((resolve) => setTimeout(resolve, 500))
		expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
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

	describe('Playing from', () => {
		const dispatched: unknown[] = []
		const originalDispatch = navigationRef.dispatch

		beforeEach(() => {
			dispatched.length = 0
			navigationRef.dispatch = ((action: unknown) => {
				dispatched.push(action)
			}) as typeof navigationRef.dispatch
		})

		afterEach(() => {
			navigationRef.dispatch = originalDispatch
		})

		const queues = [
			[
				'album',
				{ Id: 'a1', Name: 'Some Album', Type: BaseItemKind.MusicAlbum },
				{
					name: 'Album',
					params: { album: { Id: 'a1', Name: 'Some Album', Type: 'MusicAlbum' } },
				},
			],
			[
				'artist',
				{ Id: 'r1', Name: 'Some Artist', Type: BaseItemKind.MusicArtist },
				{
					name: 'Artist',
					params: { artist: { Id: 'r1', Name: 'Some Artist', Type: 'MusicArtist' } },
				},
			],
			[
				'playlist',
				{ Id: 'p1', Name: 'Some Playlist', Type: BaseItemKind.Playlist, CanDelete: true },
				{
					name: 'Playlist',
					params: {
						playlist: {
							Id: 'p1',
							Name: 'Some Playlist',
							Type: 'Playlist',
							CanDelete: true,
						},
						canEdit: true,
					},
				},
			],
		] as const

		for (const [kind, queueRef, payload] of queues) {
			it(`navigates to the ${kind} from the queue name, closing the player`, async () => {
				usePlayerQueueStore.setState({ queueRef })
				await renderPlayer()
				usePlayerStore.getState().setPlayerOpen(true)
				await waitFor(() => expect(hasPress(queueRef.Name)).toBe(true))
				press(queueRef.Name)
				expect(dispatched).toEqual([expect.objectContaining({ type: 'NAVIGATE', payload })])
				expect(usePlayerStore.getState().isPlayerOpen).toBe(false)
			})
		}

		it('does nothing for a text queue', async () => {
			usePlayerQueueStore.setState({ queueRef: 'Recently Played' })
			await renderPlayer()
			usePlayerStore.getState().setPlayerOpen(true)
			await waitFor(() => expect(hasPress('Recently Played')).toBe(true))
			press('Recently Played')
			expect(dispatched).toEqual([])
			expect(usePlayerStore.getState().isPlayerOpen).toBe(true)
		})
	})

	it('renders no player page without a current track', async () => {
		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await new Promise((resolve) => setTimeout(resolve, 500))
		expect(hasText(i18n.t('player.playingFrom'))).toBe(false)
	})
})

describe('Player scrubber touch area', () => {
	const trackHeight = 5

	beforeEach(() => {
		usePlayerQueueStore.setState({ queue: [track], currentIndex: 0 })
		recordTouchTargets()
	})

	afterEach(() => {
		stopRecordingTouchTargets()
	})

	async function renderSliderBox() {
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		const box = await settled(() => {
			const drag = touchTargetRecognizers().find(
				(recognizer) =>
					((recognizer as Partial<LongPressGestureRecognizer>).allowableMovement ?? 0) >
					SCREEN_HEIGHT,
			)
			return drag && touchTargetOf(drag)
		})
		expect(box.getFrameInWindow().width).toBeGreaterThan(0)
		return box
	}

	it('hands touches on the bar and within its hit slop to the slider, past the track ends on Android only', async () => {
		const box = await renderSliderBox()
		const controls = box.parent!.parent!
		const frame = box.getFrameInWindow()
		const centre = frame.y + frame.height / 2
		const left = frame.x + SLIDER_HIT_SLOP
		const width = frame.width - SLIDER_HIT_SLOP * 2
		expect(frame.height).toBeCloseTo((trackHeight + SLIDER_HIT_SLOP) * 2, 0)

		const onTrack = [0.01, 0.25, 0.5, 0.75, 0.99].map((fraction) => left + width * fraction)
		const pastEnds = [left - SLIDER_HIT_SLOP / 2, left + width + SLIDER_HIT_SLOP / 2]
		const pastEndsTargets = Platform.OS === 'android' ? [box.layoutNodePtr] : []
		for (const dy of [
			-SLIDER_HIT_SLOP,
			-10,
			-trackHeight / 2,
			0,
			trackHeight / 2,
			10,
			SLIDER_HIT_SLOP,
		]) {
			for (const x of [...onTrack, ...pastEnds]) {
				const targets = touchTargetsAt(controls, x, centre + dy).map(
					(view) => view.layoutNodePtr,
				)
				const expected = onTrack.includes(x) ? [box.layoutNodePtr] : pastEndsTargets
				expect({ x, dy, targets }).toEqual({ x, dy, targets: expected })
			}
		}
	})

	it('ends the slider touch area where its hit slop ends', async () => {
		const box = await renderSliderBox()
		const controls = box.parent!.parent!
		const frame = box.getFrameInWindow()
		const x = frame.x + frame.width / 2
		for (const y of [frame.y - 1, frame.y + frame.height + 1]) {
			const targets = touchTargetsAt(controls, x, y).map((view) => view.layoutNodePtr)
			expect(targets).not.toContain(box.layoutNodePtr)
		}
	})
})

describe('Player output button touch area', () => {
	beforeEach(() => {
		usePlayerQueueStore.setState({ queue: [track], currentIndex: 0 })
		recordTouchTargets()
	})

	afterEach(() => {
		stopRecordingTouchTargets()
	})

	it('takes touches within its hit slop past the button on every side', async () => {
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		const output = await settled(
			() =>
				touchTargetRecognizers()
					.filter(
						(recognizer) =>
							typeof (recognizer as { onLongPress?: unknown }).onLongPress ===
							'function',
					)
					.map((recognizer) => touchTargetOf(recognizer))
					.filter((view): view is ViewRef => {
						const frame = view?.getFrameInWindow()
						return (
							frame !== undefined &&
							frame.width < 400 &&
							frame.height > ICON_HIT_SLOP * 2 &&
							frame.y + frame.height <= SCREEN_HEIGHT
						)
					})
					.sort((a, b) => {
						const [first, second] = [a.getFrameInWindow(), b.getFrameInWindow()]
						// The rightmost button of the bottom row
						return second.y - first.y || second.x - first.x
					})[0],
		)

		let root = output
		while (root.parent) root = root.parent as ViewRef
		const frame = output.getFrameInWindow()
		const button = {
			left: frame.x + ICON_HIT_SLOP,
			top: frame.y + ICON_HIT_SLOP,
			right: frame.x + frame.width - ICON_HIT_SLOP,
			bottom: frame.y + frame.height - ICON_HIT_SLOP,
		}
		const midX = (button.left + button.right) / 2
		const midY = (button.top + button.bottom) / 2
		const reaches = (x: number, y: number) =>
			touchTargetsAt(root, x, y).some((view) => view.layoutNodePtr === output.layoutNodePtr)

		expect(button.bottom - button.top).toBeGreaterThan(20)
		for (const [outside, expected] of [
			[0, true],
			[6, true],
			[14, false],
		] as const) {
			const points = [
				[midX, button.top - outside],
				[midX, button.bottom + outside - 0.5],
				[button.left - outside, midY],
				[button.right + outside - 0.5, midY],
			]
			for (const [x, y] of points) {
				expect({ outside, x, y, reached: reaches(x!, y!) }).toEqual({
					outside,
					x,
					y,
					reached: expected,
				})
			}
		}
	})
})

/** The player screen while its sheet route is on the stack, as the root stack mounts it. */
function PlayerSheet() {
	return useIsPlayerOpen() ? <PlayerScreen /> : null
}

describe('Player artwork after the window resizes while the player is closed', () => {
	const PORTRAIT = { width: 400, height: 860 }
	const LANDSCAPE = { width: 860, height: 480 }
	let artworkBoxes: ReturnType<typeof recordViewRefs>

	function expectArtworkToFill() {
		const box = artworkBoxes.views.at(-1)!
		const height = box.getFrame().height
		expect(height).toBeGreaterThan(10)
		const { artwork } = artworkFrames()!
		expect(Math.abs(artwork.height - height)).toBeLessThan(1)
		expect(Math.abs(artwork.width - height)).toBeLessThan(1)
	}

	const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

	beforeEach(() => {
		usePlayerQueueStore.setState({ queue: [track], currentIndex: 0 })
		artworkBoxes = recordViewRefs(
			({ layout }) =>
				(layout as { paddingHorizontal?: unknown } | undefined)?.paddingHorizontal === 7 &&
				(layout as { marginHorizontal?: unknown }).marginHorizontal === 18,
		)
	})

	afterEach(() => artworkBoxes.stop())

	for (const [name, first, second] of [
		['portrait, then landscape', PORTRAIT, LANDSCAPE],
		['landscape, then portrait', LANDSCAPE, PORTRAIT],
	] as const) {
		it(`sizes the artwork for the window it reopens in (${name})`, async () => {
			await render(
				<QueryClientProvider client={testQueryClient}>
					<ThemeProvider>
						<ResizableWindow size={first}>
							<PlayerSheet />
						</ResizableWindow>
					</ThemeProvider>
				</QueryClientProvider>,
			)
			usePlayerStore.getState().setPlayerOpen(true)
			await waitFor(expectArtworkToFill, { timeout: 3000 })
			usePlayerStore.getState().setPlayerOpen(false)
			await sleep(1500)
			resizeWindow(second)
			await sleep(500)
			usePlayerStore.getState().setPlayerOpen(true)
			await waitFor(expectArtworkToFill, { timeout: 3000 })
			await sleep(1500)
			expectArtworkToFill()
		}, 20000)
	}
})
