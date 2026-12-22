import { getDisplayScaleSync } from 'app-deviceinfo'
import { Component, createRef, useEffect, useState, type ReactNode } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import {
	Image,
	LongPressGestureRecognizer,
	PanGestureRecognizer,
	TapGestureRecognizer,
	Text,
	View,
	type ListScrollEvent,
	type ViewRef,
} from 'nitro-ui-renderer'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { BottomTabBarHeightContext } from 'nitro-ui-navigation'
import RecycledList, {
	type RecycledListRef,
} from '../../../../Global/components/Lists/recycled-list'
import SectionList, { type SectionListRef } from '../../../../Global/components/Lists/section-list'
import ListStickyHeader from '../../../../Global/components/Lists/list-sticky-header'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import List from '../../../../Global/components/Lists/utils'
import { sizableTextLineBox, textMeasurementRounding } from '../../../../../theme/tokens'

const ROW_HEIGHT = 50
const HEADER_HEIGHT = 30

const scale = getDisplayScaleSync()
const onPixelGrid = (points: number) => Math.round(points * scale) / scale
const stickyHeaderHeight = onPixelGrid(
	16 + (Platform.OS === 'ios' ? textMeasurementRounding(sizableTextLineBox) : sizableTextLineBox),
)

const rows = Array.from({ length: 200 }, (_, index) => ({ Id: `item-${index}` }))

const sections = 'ABCDEFGHIJ'.split('').map((title) => ({
	title,
	data: Array.from({ length: 20 }, (_, index) => ({ Id: `${title}-${index}` })),
}))

const views = new Map<string, Set<ViewRef>>()
const shownLabels = new WeakMap<ViewRef, string>()

const mounted = new Set<string>()
/** Called with the label of each row the first time it mounts. */
let onFirstMount: ((label: string) => void) | undefined

const track = (label: string) => (view: ViewRef | null) => {
	if (!view) return
	if (!mounted.has(label)) {
		mounted.add(label)
		onFirstMount?.(label)
	}
	shownLabels.set(view, label)
	const known = views.get(label) ?? new Set<ViewRef>()
	known.add(view)
	views.set(label, known)
}

function Row({ label, height = ROW_HEIGHT }: { label: string; height?: number }) {
	return (
		<View ref={track(label)} layout={{ height }}>
			<Text>{label}</Text>
		</View>
	)
}

const rowTops = (box: React.RefObject<ViewRef | null>) => {
	const origin = box.current!.getFrameInWindow().y
	return [0, 1, 2, 3].map((index) =>
		[...(views.get(`item-${index}`) ?? [])]
			.filter((view) => shownLabels.get(view) === `item-${index}`)
			.map((view) => Math.round(view.getFrameInWindow().y - origin)),
	)
}

function Column({ label }: { label: string }) {
	return (
		<View ref={track(label)} layout={{ width: ROW_HEIGHT }}>
			<Text>{label}</Text>
		</View>
	)
}

const PIXEL = new Uint8Array([
	137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0,
	0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 207, 192, 240, 31, 0, 5,
	0, 1, 255, 137, 153, 61, 29, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
])

function Artwork({ label, loaded }: { label: string; loaded: Set<string> }) {
	const [image] = useState(
		() =>
			new ImageLoader(
				async () => {
					loaded.add(label)
					return PIXEL.slice().buffer
				},
				{ allowCaching: false },
			),
	)
	return <Image image={image} layout={{ width: ROW_HEIGHT, height: ROW_HEIGHT }} />
}

function Box({ children }: { children: React.ReactNode }) {
	return <View layout={{ width: 300, height: 400 }}>{children}</View>
}

describe('RecycledList', () => {
	it('renders header, rows and footer, and pages at the end', async () => {
		const onEndReached = fn()
		const onScroll = fn((_: ListScrollEvent) => {})
		const list = createRef<RecycledListRef>()
		const header = createRef<ViewRef>()
		await render(
			<Box>
				<List
					ref={list}
					data={rows}
					renderItem={({ item }) => <Row label={item.Id} />}
					ListHeaderComponent={<View ref={header} layout={{ height: 20 }} />}
					ListFooterComponent={<View layout={{ height: 20 }} />}
					onEndReached={onEndReached}
					onScroll={onScroll}
				/>
			</Box>,
		)
		await waitFor(() => expect(header.current).toBeTruthy())
		await waitFor(() => expect(onScroll).toHaveBeenCalled())
		expect(onEndReached).not.toHaveBeenCalled()
		list.current?.scrollToEnd({ animated: false })
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
	})

	it('keeps the tab bar inset at its tallest while the tab bar minimizes', async () => {
		const onScroll = fn((_: ListScrollEvent) => {})
		const list = createRef<RecycledListRef>()
		const box = createRef<ViewRef>()
		views.clear()
		const screen = (tabBarHeight: number) => (
			<BottomTabBarHeightContext.Provider value={tabBarHeight}>
				<View ref={box} layout={{ width: 300, height: 400 }}>
					<RecycledList
						ref={list}
						data={rows.slice(0, 30)}
						keyExtractor={(item) => item.Id}
						renderItem={({ item }) => <Row label={item.Id} />}
						estimatedItemSize={ROW_HEIGHT}
						onScroll={onScroll}
					/>
				</View>
			</BottomTabBarHeightContext.Provider>
		)
		// What the inset leaves below the last row, scrolled to the end. The scroll events' lengths
		// would say the same on iOS, but Android's are RecyclerView's scrollbar estimates, which
		// scale the rows it has laid out by their average size, the taller inset among them.
		const belowLastRow = () => {
			const bottom = box.current!.getFrameInWindow()
			const [row] = [...(views.get('item-29') ?? [])].filter(
				(view) => shownLabels.get(view) === 'item-29',
			)
			const frame = row!.getFrameInWindow()
			return Math.round(bottom.y + bottom.height - (frame.y + frame.height))
		}
		const result = await render(screen(140))
		await waitFor(() => expect(onScroll).toHaveBeenCalled())
		list.current?.scrollToEnd({ animated: false })
		await waitFor(() => expect(belowLastRow()).toBe(140))
		await result.rerender(screen(80))
		await new Promise((resolve) => setTimeout(resolve, 100))
		expect(belowLastRow()).toBe(140)
		await result.rerender(screen(160))
		list.current?.scrollToEnd({ animated: false })
		await waitFor(() => expect(belowLastRow()).toBe(160))
	})

	// https://github.com/Jellify-Music/App/issues/1821
	it('keeps its rows consistent when they shrink while a cell is being laid out', async () => {
		const list = createRef<RecycledListRef>()
		let shrink: () => void = () => {}
		const shown = (label: string) =>
			[...(views.get(label) ?? [])].some((view) => shownLabels.get(view) === label)
		function ShrinkingList() {
			const [data, setData] = useState(rows)
			useEffect(() => {
				shrink = () => setData(rows.slice(0, 2))
			}, [])
			return (
				<RecycledList
					ref={list}
					data={data}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					estimatedItemSize={ROW_HEIGHT}
				/>
			)
		}
		views.clear()
		mounted.clear()
		await render(
			<Box>
				<ShrinkingList />
			</Box>,
		)
		await waitFor(() => expect(shown('item-0')).toBe(true))
		let shrunk = false
		// The native layout pass after the scroll binds these rows one by one, so the first one
		// replaces the data while the pass still has rows left to ask for.
		onFirstMount = (label) => {
			if (shrunk || Number(label.split('-')[1]) < 100) return
			shrunk = true
			shrink()
		}
		try {
			list.current?.scrollToOffset({ offset: 120 * ROW_HEIGHT, animated: true })
			await waitFor(() => expect(shrunk).toBe(true))
			await waitFor(() => expect(shown('item-1')).toBe(true))
		} finally {
			onFirstMount = undefined
		}
	})

	it('scrolls an index to a fraction of the viewport', async () => {
		const onScroll = fn((_: ListScrollEvent) => {})
		const list = createRef<RecycledListRef>()
		const box = createRef<ViewRef>()
		views.clear()
		await render(
			<View ref={box} layout={{ width: 300, height: 400 }}>
				<RecycledList
					ref={list}
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					estimatedItemSize={ROW_HEIGHT}
					onScroll={onScroll}
				/>
			</View>,
		)
		await waitFor(() => expect(onScroll).toHaveBeenCalled())
		list.current?.scrollToIndex({ index: 100, viewPosition: 0.1, animated: false })
		await waitFor(() => {
			const origin = box.current!.getFrameInWindow().y
			const row = views.get('item-100')
			expect(row).toBeTruthy()
			const frames = [...row!].map((view) => view.getFrameInWindow().y - origin)
			expect(frames.some((y) => Math.abs(y - 0.1 * (400 - ROW_HEIGHT)) < 1)).toBe(true)
		})
	})

	it('mounts rows up to 2x the draw distance plus the estimated row height below the start', async () => {
		views.clear()
		await render(
			<View layout={{ width: 300, height: 420 }}>
				<RecycledList
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					estimatedItemSize={ROW_HEIGHT}
				/>
			</View>,
		)
		await waitFor(() => expect(views.get('item-19')).toBeTruthy())
		expect(views.get('item-20')).toBeUndefined()
	})

	if (Platform.OS === 'android') {
		it('lays out the viewport and a short buffer first, then the rest of the draw distance after the first draw', async () => {
			views.clear()
			mounted.clear()
			// The rows mounted by the first frame after the first row: what the list draws first
			const firstDraw: number[] = []
			onFirstMount = (label) => {
				if (label === 'item-0') requestAnimationFrame(() => firstDraw.push(mounted.size))
			}
			await render(
				<View layout={{ width: 300, height: 420 }}>
					<RecycledList
						data={rows}
						keyExtractor={(item) => item.Id}
						renderItem={({ item }) => <Row label={item.Id} />}
						estimatedItemSize={ROW_HEIGHT}
					/>
				</View>,
			)
			await waitFor(() => expect(views.get('item-19')).toBeTruthy())
			onFirstMount = undefined
			// Timing the gaps between mounts is too noisy on an emulator to find the first draw
			const [buffered] = firstDraw
			expect(buffered).toBeGreaterThanOrEqual(Math.ceil(420 / ROW_HEIGHT))
			expect(buffered).toBeLessThan(20)
		})
	}

	it('measures the start of the list from the first row after the header', async () => {
		views.clear()
		await render(
			<View layout={{ width: 300, height: 420 }}>
				<RecycledList
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					ListHeaderComponent={<View layout={{ height: ROW_HEIGHT }} />}
					estimatedItemSize={ROW_HEIGHT}
				/>
			</View>,
		)
		await waitFor(() => expect(views.get('item-19')).toBeTruthy())
		expect(views.get('item-20')).toBeUndefined()
	})

	for (const drawDistance of [undefined, 0]) {
		it(`keeps rows their own height after a taller header (drawDistance ${drawDistance})`, async () => {
			const box = createRef<ViewRef>()
			views.clear()
			await render(
				<View ref={box} layout={{ width: 300, height: 400 }}>
					<RecycledList
						data={rows}
						keyExtractor={(item) => item.Id}
						renderItem={({ item }) => <Row label={item.Id} />}
						estimatedItemSize={ROW_HEIGHT}
						drawDistance={drawDistance}
						ListHeaderComponent={<View layout={{ height: 2 * ROW_HEIGHT }} />}
					/>
				</View>,
			)
			await waitFor(() => expect(rowTops(box)).toEqual([[100], [150], [200], [250]]))
		})
	}

	it('moves rows after a header that grows in place', async () => {
		const box = createRef<ViewRef>()
		const grow = { current: () => {} }
		function Header() {
			const [height, setHeight] = useState(ROW_HEIGHT)
			useEffect(() => {
				grow.current = () => setHeight(2 * ROW_HEIGHT)
			})
			return <View layout={{ height }} />
		}
		views.clear()
		await render(
			<View ref={box} layout={{ width: 300, height: 400 }}>
				<RecycledList
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					estimatedItemSize={ROW_HEIGHT}
					ListHeaderComponent={Header}
				/>
			</View>,
		)
		await waitFor(() => expect(rowTops(box)).toEqual([[50], [100], [150], [200]]))
		grow.current()
		await waitFor(() => expect(rowTops(box)).toEqual([[100], [150], [200], [250]]))
	})

	it("uses LegendList's 100 pt estimated item size near the start when none is set", async () => {
		views.clear()
		await render(
			<Box>
				<RecycledList
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} height={44} />}
				/>
			</Box>,
		)
		await waitFor(() => expect(views.get('item-22')).toBeTruthy())
		expect(views.get('item-23')).toBeUndefined()
	})

	it('mounts rows up to 1.5x the draw distance below the viewport once scrolled', async () => {
		const list = createRef<RecycledListRef>()
		const onScroll = fn((_: ListScrollEvent) => {})
		await render(
			<View layout={{ width: 300, height: 420 }}>
				<RecycledList
					ref={list}
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					estimatedItemSize={ROW_HEIGHT}
					onScroll={onScroll}
				/>
			</View>,
		)
		await waitFor(() => expect(onScroll).toHaveBeenCalled())
		views.clear()
		list.current?.scrollToOffset({ offset: 1000, animated: false })
		await waitFor(() => expect(views.get('item-35')).toBeTruthy(), { timeout: 3000 })
		expect(views.get('item-36')).toBeUndefined()
	})

	it('mounts columns up to a custom draw distance right of the viewport', async () => {
		views.clear()
		await render(
			<Box>
				<RecycledList
					horizontal
					drawDistance={120}
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Column label={item.Id} />}
					estimatedItemSize={ROW_HEIGHT}
				/>
			</Box>,
		)
		await waitFor(() => expect(views.get('item-11')).toBeTruthy())
		expect(views.get('item-12')).toBeUndefined()
	})

	it('loads the images of columns rendered ahead of the viewport', async () => {
		const loaded = new Set<string>()
		await render(
			<Box>
				<RecycledList
					horizontal
					drawDistance={120}
					data={rows}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => (
						<Artwork key={item.Id} label={item.Id} loaded={loaded} />
					)}
					estimatedItemSize={ROW_HEIGHT}
				/>
			</Box>,
		)
		await waitFor(() => expect(loaded.has('item-11')).toBe(true), { timeout: 3000 })
		expect(loaded.has('item-12')).toBe(false)
	})

	it('renders the empty component without rows', async () => {
		const empty = createRef<ViewRef>()
		await render(
			<Box>
				<List
					data={[]}
					renderItem={() => null}
					ListEmptyComponent={<View ref={empty} layout={{ height: 20 }} />}
				/>
			</Box>,
		)
		await waitFor(() => expect(empty.current).toBeTruthy())
	})

	it('rebinds the header, footer and empty slots when their element changes', async () => {
		const seen = (label: string) => {
			const found = views.get(label)
			return !!found && found.size > 0
		}
		const list = (label: string, data: readonly { Id: string }[]) => (
			<Box>
				<RecycledList
					data={data}
					keyExtractor={(item) => item.Id}
					renderItem={({ item }) => <Row label={item.Id} />}
					ListHeaderComponent={<Row label={`header-${label}`} />}
					ListFooterComponent={<Row label={`footer-${label}`} />}
					ListEmptyComponent={<Row label={`empty-${label}`} />}
				/>
			</Box>
		)
		views.clear()
		const result = await render(list('one', []))
		await waitFor(() => {
			expect(seen('header-one')).toBe(true)
			expect(seen('empty-one')).toBe(true)
			expect(seen('footer-one')).toBe(true)
		})
		await result.rerender(list('two', []))
		await waitFor(() => {
			expect(seen('header-two')).toBe(true)
			expect(seen('empty-two')).toBe(true)
			expect(seen('footer-two')).toBe(true)
		})
	})
})

describe('SectionList', () => {
	const renderSections = async (list: React.RefObject<SectionListRef | null>) => {
		const box = createRef<ViewRef>()
		views.clear()
		await render(
			<View ref={box} layout={{ width: 300, height: 400 }}>
				<SectionList
					ref={list}
					sections={sections}
					stickySectionHeadersEnabled
					estimatedItemSize={ROW_HEIGHT}
					renderSectionHeader={({ section }) => (
						<View
							ref={track(section.title)}
							layout={{ height: HEADER_HEIGHT }}
							style={{ background: 'white' }}>
							<Text>{section.title}</Text>
						</View>
					)}
					renderItem={({ item }) => <Row label={item.Id} />}
				/>
			</View>,
		)
		await waitFor(() => expect(views.get('A')?.size).toBeTruthy())
		return (label: string, expected: number) => {
			const origin = box.current!.getFrameInWindow().y
			return [...views.get(label)!].some((view) => {
				try {
					return Math.abs(view.getFrameInWindow().y - origin - expected) < 1
				} catch {
					return false
				}
			})
		}
	}

	it('scrolls to a section location with the first item at 10% of the viewport', async () => {
		const list = createRef<SectionListRef>()
		const top = await renderSections(list)
		list.current?.scrollToLocation({
			sectionIndex: 3,
			itemIndex: 0,
			viewPosition: 0.1,
			animated: false,
		})
		await waitFor(() => expect(top('D-0', 0.1 * (400 - ROW_HEIGHT))).toBe(true))
	})

	it('pins the current section header to the top', async () => {
		const list = createRef<SectionListRef>()
		const top = await renderSections(list)
		list.current?.scrollToLocation({ sectionIndex: 2, itemIndex: 5, animated: false })
		await waitFor(() => expect(top('C-5', 0)).toBe(true))
		await waitFor(() => expect(top('C', 0)).toBe(true))
	})

	it('lets the next header push the pinned one out', async () => {
		const list = createRef<SectionListRef>()
		const top = await renderSections(list)
		list.current?.scrollToLocation({
			sectionIndex: 3,
			itemIndex: -1,
			viewOffset: 10,
			animated: false,
		})
		await waitFor(() => expect(top('D', 10)).toBe(true))
		await waitFor(() => expect(top('C', 10 - HEADER_HEIGHT)).toBe(true))
	})
})

class Probe extends Component<{ children: ReactNode }> {
	render() {
		return this.props.children
	}
}

type Fiber = { tag: number; stateNode: unknown; child: Fiber | null; sibling: Fiber | null }

const HOST_COMPONENT = 5

function hostViews(probe: Probe): ViewRef[] {
	const found: ViewRef[] = []
	const walk = (fiber: Fiber) => {
		for (let child = fiber.child; child; child = child.sibling) {
			if (child.tag === HOST_COMPONENT) found.push(child.stateNode as ViewRef)
			walk(child)
		}
	}
	walk((probe as unknown as { _reactInternals: Fiber })._reactInternals)
	return found
}

describe('ListStickyHeader', () => {
	it('is 38 pt tall with a 2 pt underline at the bottom', async () => {
		const probe = createRef<Probe>()
		await render(
			<ThemeProvider>
				<View layout={{ width: 300 }}>
					<Probe ref={probe}>
						<ListStickyHeader text='A' />
					</Probe>
				</View>
			</ThemeProvider>,
		)
		await waitFor(() => {
			const hosts = hostViews(probe.current!)
			const header = hosts[0]!.getFrameInWindow()
			const underline = hosts[hosts.length - 1]!.getFrameInWindow()
			expect(header.height).toBeCloseTo(stickyHeaderHeight, 2)
			expect(underline.height).toBeCloseTo(onPixelGrid(2), 2)
			expect(underline.width).toBeCloseTo(header.width, 2)
			expect(underline.y + underline.height).toBeCloseTo(header.y + header.height, 2)
		})
	})

	it('takes its content height in a list row, above the section rows', async () => {
		const box = createRef<ViewRef>()
		views.clear()
		await render(
			<ThemeProvider>
				<View ref={box} layout={{ width: 300, height: 400 }}>
					<SectionList
						sections={sections}
						stickySectionHeadersEnabled
						estimatedItemSize={ROW_HEIGHT}
						renderSectionHeader={({ section }) => (
							<View ref={track(section.title)}>
								<ListStickyHeader text={section.title} />
							</View>
						)}
						renderItem={({ item }) => <Row label={item.Id} />}
					/>
				</View>
			</ThemeProvider>,
		)
		const frames = (label: string) =>
			[...(views.get(label) ?? [])].flatMap((view) => {
				try {
					return [view.getFrameInWindow()]
				} catch {
					return []
				}
			})
		await waitFor(() => {
			const origin = box.current!.getFrameInWindow().y
			const header = frames('A').find((frame) => Math.abs(frame.y - origin) < 1)
			expect(header?.height ?? 0).toBeCloseTo(stickyHeaderHeight, 2)
			const firstRow = frames('A-0').map((frame) => frame.y - origin)
			expect(firstRow.some((y) => Math.abs(y - 38) < 1)).toBe(true)
		})
	})
})

describe('gesture recognizer location', () => {
	it('reads a point in a view for every recognizer type', async () => {
		const view = createRef<ViewRef>()
		await render(<View ref={view} layout={{ width: 100, height: 100 }} />)
		await waitFor(() => expect(view.current).toBeTruthy())
		for (const recognizer of [
			new TapGestureRecognizer(),
			new PanGestureRecognizer(),
			new LongPressGestureRecognizer(),
		]) {
			const point = recognizer.location(view.current!)
			expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true)
			recognizer.dispose()
		}
	})
})
