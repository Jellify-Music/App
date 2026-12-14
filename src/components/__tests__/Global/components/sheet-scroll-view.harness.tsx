import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import {
	GestureRecognizerState,
	PanGestureRecognizer,
	ScrollView,
	ScrollViewContent,
	Text,
	View,
	type ScrollEvent,
	type ViewRef,
} from 'nitro-ui-renderer'
import { View as StyledView } from 'unistyles'
import RecycledList, { type RecycledListRef } from '../../../Global/components/Lists/recycled-list'
import { Sheet } from '../../../Global/components/sheet'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import {
	propsOfType,
	recordPresses,
	stopRecordingPresses,
} from '../../../../__tests__/support/press'

type ScrollHandle =
	NonNullable<React.ComponentProps<typeof ScrollView>['ref']> extends React.Ref<infer T>
		? T
		: never

const VIEWPORT = 300
const CONTENT = 2000
const SCREEN = 800
const RESTING_TOP = SCREEN * 0.15

let scroll: ScrollHandle | null = null
let content: ViewRef | null = null
let events: ScrollEvent[] = []

const lastY = () => events[events.length - 1]?.contentOffset.y ?? 0

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function PlainScrollView({ enabled = true }: { enabled?: boolean }) {
	return (
		<ThemeProvider>
			<View layout={{ width: 300, height: VIEWPORT }}>
				<ScrollView
					ref={(node) => {
						scroll = node
					}}
					scrollEnabled={enabled}
					onScroll={(event) => events.push(event)}>
					<ScrollViewContent>
						<View layout={{ height: CONTENT }} />
					</ScrollViewContent>
				</ScrollView>
			</View>
		</ThemeProvider>
	)
}

const ROWS = Array.from({ length: 60 }, (_, index) => `row-${index}`)

let listRef: RecycledListRef | null = null

function HandoffList() {
	const handoff = Sheet.useListHandoff()
	return (
		<RecycledList<string>
			ref={(node) => {
				listRef = node
			}}
			data={ROWS}
			keyExtractor={(item) => item}
			renderItem={({ item }) => (
				<View layout={{ height: 60 }}>
					<Text>{item}</Text>
				</View>
			)}
			layout={{ flex: 1 }}
			{...handoff}
		/>
	)
}

function SheetWithScroll({ list = false }: { list?: boolean }) {
	return (
		<ThemeProvider>
			<View layout={{ width: 400, height: SCREEN }}>
				<Sheet
					open
					snapPointsMode='percent'
					snapPoints={[85]}
					modal
					dismissOnOverlayPress
					dismissOnSnapToBottom
					onOpenChange={() => {}}>
					<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
					<Sheet.Background backgroundColor='background' />
					<Sheet.Container>
						<View
							ref={(node) => {
								content = node
							}}
							layout={{ flex: 1 }}>
							{list ? (
								<HandoffList />
							) : (
								<Sheet.ScrollView
									ref={(node) => {
										scroll = node
									}}>
									<ScrollViewContent>
										<View layout={{ height: CONTENT }} />
									</ScrollViewContent>
								</Sheet.ScrollView>
							)}
						</View>
					</Sheet.Container>
				</Sheet>
			</View>
		</ThemeProvider>
	)
}

beforeEach(() => {
	scroll = null
	content = null
	events = []
})

describe('ScrollView', () => {
	it('reports the offset when scrolled to an offset', async () => {
		await render(<PlainScrollView />)
		await waitFor(() => expect(scroll).not.toBeNull())
		await wait(300)
		scroll!.scrollToOffset(0, 120, false)
		await waitFor(() => expect(lastY()).toBeCloseTo(120, 0))
	})

	it('scrolls to an offset with animation', async () => {
		await render(<PlainScrollView />)
		await wait(300)
		scroll!.scrollToOffset(0, 250, true)
		await waitFor(() => expect(lastY()).toBeCloseTo(250, 0), { timeout: 3000 })
		expect(events.length).toBeGreaterThan(2)
	})

	it('clamps the offset to the scrollable range', async () => {
		await render(<PlainScrollView />)
		await wait(300)
		scroll!.scrollToOffset(0, 99999, false)
		await waitFor(() => expect(lastY()).toBeCloseTo(CONTENT - VIEWPORT, 0))
		scroll!.scrollToOffset(0, -500, false)
		await waitFor(() => expect(lastY()).toBeLessThanOrEqual(0))
		expect(lastY()).toBeGreaterThan(-200)
	})

	it('reports at most one event per frame while scrolling', async () => {
		await render(<PlainScrollView />)
		await wait(300)
		events = []
		const started = Date.now()
		scroll!.scrollToOffset(0, 1500, true)
		await waitFor(() => expect(lastY()).toBeCloseTo(1500, 0), { timeout: 5000 })
		const seconds = (Date.now() - started) / 1000
		expect(events.length).toBeLessThanOrEqual(Math.ceil(seconds * 130) + 2)
	})

	it('turns user scrolling off and on with scrollEnabled', async () => {
		await render(<PlainScrollView enabled={false} />)
		await waitFor(() => expect(scroll?.scrollEnabled).toBe(false))
		await wait(300)
		scroll!.scrollToOffset(0, 80, false)
		await waitFor(() => expect(lastY()).toBeCloseTo(80, 0))
		await render(<PlainScrollView enabled />)
		await waitFor(() => expect(scroll?.scrollEnabled).toBe(true))
	})
})

describe('Sheet.ScrollView', () => {
	afterEach(() => stopRecordingPresses())

	const dragPan = () => {
		const outer = [...propsOfType(StyledView), ...propsOfType(View)].find(
			(props) =>
				(props.gestureRecognizers as unknown[] | undefined)?.[0] instanceof
				PanGestureRecognizer,
		)
		const list = outer?.gestureRecognizers as unknown[]
		const recognizer = list[0] as PanGestureRecognizer
		let translationY = 0
		let velocityY = 0
		const define = (name: string, value: unknown) =>
			Object.defineProperty(recognizer, name, { value, configurable: true })
		define('translation', () => ({ x: 0, y: translationY }))
		define('velocity', () => ({ x: 0, y: velocityY }))
		define('location', () => ({ x: 100, y: 100 }))
		const send = (state: GestureRecognizerState) => {
			define('state', state)
			recognizer.onPan?.(recognizer, content!)
		}
		return {
			shouldBegin: (y: number) => {
				translationY = y
				return recognizer.gestureRecognizerShouldBegin?.(recognizer, content!)
			},
			begin: () => {
				translationY = 0
				send(GestureRecognizerState.Began)
			},
			move: (y: number) => {
				translationY = y
				send(GestureRecognizerState.Changed)
			},
			end: (velocity = 0) => {
				velocityY = velocity
				send(GestureRecognizerState.Ended)
			},
		}
	}

	const top = () => content!.getFrameInWindow().y

	async function mount() {
		recordPresses()
		await render(<SheetWithScroll />)
		await waitFor(() => expect(top()).toBeCloseTo(RESTING_TOP, 0), { timeout: 3000 })
		await waitFor(() => expect(scroll).not.toBeNull())
	}

	it('drags the sheet down while the content is at the top, locking the scrolling', async () => {
		await mount()
		const pan = dragPan()
		expect(pan.shouldBegin(12)).toBe(true)
		pan.begin()
		pan.move(60)
		await waitFor(() => expect(top()).toBeCloseTo(RESTING_TOP + 60, 0))
		expect(scroll!.scrollEnabled).toBe(false)
		pan.end()
		await waitFor(() => expect(scroll!.scrollEnabled).toBe(true))
		await waitFor(() => expect(top()).toBeCloseTo(RESTING_TOP, 0), { timeout: 3000 })
	})

	it('leaves an upward drag at the top to the content', async () => {
		await mount()
		expect(dragPan().shouldBegin(-30)).toBe(false)
	})

	it('scrolls the content instead of dragging the sheet once scrolled', async () => {
		await mount()
		scroll!.scrollToOffset(0, 100, false)
		const pan = dragPan()
		await waitFor(() => expect(pan.shouldBegin(12)).toBe(false))
		expect(top()).toBeCloseTo(RESTING_TOP, 0)
	})

	it('hands the drag back to the sheet after scrolling to the top again', async () => {
		await mount()
		scroll!.scrollToOffset(0, 100, false)
		const pan = dragPan()
		await waitFor(() => expect(pan.shouldBegin(12)).toBe(false))
		scroll!.scrollToOffset(0, 0, false)
		await waitFor(() => expect(pan.shouldBegin(12)).toBe(true))
	})
})

describe('Sheet with a list', () => {
	afterEach(() => stopRecordingPresses())

	const dragPan = () => {
		const outer = [...propsOfType(StyledView), ...propsOfType(View)].find(
			(props) =>
				(props.gestureRecognizers as unknown[] | undefined)?.[0] instanceof
				PanGestureRecognizer,
		)
		const recognizer = (outer?.gestureRecognizers as unknown[])[0] as PanGestureRecognizer
		let translationY = 0
		const define = (name: string, value: unknown) =>
			Object.defineProperty(recognizer, name, { value, configurable: true })
		define('translation', () => ({ x: 0, y: translationY }))
		define('velocity', () => ({ x: 0, y: 0 }))
		define('location', () => ({ x: 100, y: 100 }))
		return {
			shouldBegin: (y: number) => {
				translationY = y
				return recognizer.gestureRecognizerShouldBegin?.(recognizer, content!)
			},
		}
	}

	async function mount() {
		listRef = null
		recordPresses()
		await render(<SheetWithScroll list />)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0), {
			timeout: 3000,
		})
		await waitFor(() => expect(listRef).not.toBeNull())
		await wait(300)
	}

	it('drags the sheet from the list at its top and leaves it once scrolled', async () => {
		await mount()
		const pan = dragPan()
		expect(pan.shouldBegin(12)).toBe(true)
		expect(pan.shouldBegin(-30)).toBe(false)
		listRef!.scrollToOffset({ offset: 200, animated: false })
		await waitFor(() => expect(pan.shouldBegin(12)).toBe(false))
		listRef!.scrollToOffset({ offset: 0, animated: false })
		await waitFor(() => expect(pan.shouldBegin(12)).toBe(true))
	})
})
