import { getDisplayScaleSync } from 'app-deviceinfo'
import { Component, createRef, type ReactNode } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import {
	LongPressGestureRecognizer,
	PanGestureRecognizer,
	TapGestureRecognizer,
	Text,
	View,
	type ListScrollEvent,
	type ViewRef,
} from 'nitro-ui-renderer'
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

const track = (label: string) => (view: ViewRef | null) => {
	if (!view) return
	const known = views.get(label) ?? new Set<ViewRef>()
	known.add(view)
	views.set(label, known)
}

function Row({ label }: { label: string }) {
	return (
		<View ref={track(label)} layout={{ height: ROW_HEIGHT }}>
			<Text>{label}</Text>
		</View>
	)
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
