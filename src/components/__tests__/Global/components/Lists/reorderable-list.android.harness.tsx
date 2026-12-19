import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ListScrollEvent, type ViewRef } from 'nitro-ui-renderer'
import ReorderableList, {
	ReorderHandle,
	type ReorderEvent,
} from '../../../../Global/components/Lists/reorderable-list'
import type { RecycledListRef } from '../../../../Global/components/Lists/recycled-list'
import { usePanGesture } from '../../../../../hooks/gestures'
import { deviceServer } from '../../../../../__tests__/support/device-server'
import { displayScale } from '../../../../../__tests__/support/row-height'

const ROW = 50
const HANDLE = 40

type Item = { Id: string }

const rows: Item[] = Array.from({ length: 30 }, (_, index) => ({ Id: `row-${index}` }))

const RED = '#ff0000'
const BLUE = '#0000ff'

const handles = new Map<string, ViewRef>()

function Row({ id, index }: { id: string; index: number }) {
	return (
		<View
			style={{ background: index % 2 === 0 ? RED : BLUE }}
			layout={{ height: ROW, flexDirection: 'row', alignItems: 'center' }}>
			<View
				ref={(view) => {
					if (!view) return
					handles.set(id, view)
					return () => {
						if (handles.get(id) === view) handles.delete(id)
					}
				}}
				layout={{ width: HANDLE, height: ROW }}>
				<ReorderHandle layout={{ flex: 1 }} />
			</View>
			<Text>{id}</Text>
		</View>
	)
}

const createProbe = () => {
	const offset = { current: 0 }
	let list: RecycledListRef | null = null
	return {
		onReorder: fn((_: ReorderEvent<Item>) => {}),
		onPan: fn(),
		onRefresh: fn(),
		onScroll: (event: ListScrollEvent) => {
			offset.current = event.offset
		},
		offset,
		setList: (ref: RecycledListRef | null) => {
			list = ref
		},
		list: () => list,
	}
}

type Probe = ReturnType<typeof createProbe>

/** A reorderable list with pull-to-refresh inside a vertical pan, like the queue in the player's pager. */
function Scene({ onPan, onReorder, onRefresh, onScroll, setList }: Probe) {
	const pan = usePanGesture({ activeOffsetY: [-10, 10], onActivate: () => onPan() })
	return (
		<View
			layout={{ marginTop: 150, width: 300, height: 400 }}
			gestureRecognizers={pan.recognizers}>
			<ReorderableList
				ref={setList}
				data={rows}
				keyExtractor={(item) => item.Id}
				estimatedItemSize={ROW}
				renderItem={({ item, index }) => <Row id={item.Id} index={index} />}
				onReorder={onReorder}
				refreshControl={{ refreshing: false, onRefresh: () => onRefresh() }}
				onScroll={onScroll}
			/>
		</View>
	)
}

async function mount() {
	handles.clear()
	const probe = createProbe()
	await render(<Scene {...probe} />)
	await waitFor(() => expect(handles.get('row-6')).toBeTruthy())
	return probe
}

async function motion(events: { action: string; x: number; y: number; wait?: number }[]) {
	const response = await deviceServer('/motion', {
		method: 'POST',
		body: JSON.stringify({ events }),
	})
	expect(await response.text()).toBe('ok')
}

/** Holds the handle of `id` for 800 ms, then drags it `by` points in steps without lifting the finger. */
async function hold(id: string, by: number) {
	const frame = handles.get(id)!.getFrameInWindow()
	const x = (frame.x + frame.width / 2) * displayScale
	const y = (frame.y + frame.height / 2) * displayScale
	const steps = 6
	await motion([
		{ action: 'DOWN', x, y, wait: 800 },
		...Array.from({ length: steps }, (_, step) => ({
			action: 'MOVE',
			x,
			y: y + (by * displayScale * (step + 1)) / steps,
			wait: 50,
		})),
	])
	return { x, y: y + by * displayScale }
}

const lift = (at: { x: number; y: number }) => motion([{ action: 'UP', ...at }])

async function drag(id: string, by: number) {
	await lift(await hold(id, by))
}

/** The screen colors at `x` between `top` and `bottom` in window coordinates, as `#rrggbb`. */
async function colorsAt(x: number, top: number, bottom: number) {
	const [px, from, to] = [x, top, bottom].map((value) => Math.round(value * displayScale))
	const response = await deviceServer(`/screen-column/${px}/${from}/${to}`)
	return JSON.parse(await response.text()) as string[]
}

describe('ReorderableList drag on Android', () => {
	it('keeps the enclosing pan and pull-to-refresh out of a downward drag at the top', async () => {
		const probe = await mount()
		await drag('row-0', 3 * ROW)
		await waitFor(() => expect(probe.onReorder).toHaveBeenCalledTimes(1), { timeout: 3000 })
		const event = probe.onReorder.mock.calls[0]![0]
		expect(event.fromIndex).toBe(0)
		expect(event.toIndex).toBe(3)
		expect(probe.onPan).not.toHaveBeenCalled()
		expect(probe.onRefresh).not.toHaveBeenCalled()
		expect(probe.offset.current).toBe(0)
	})

	it('reorders on a short upward drag in a scrolled list without scrolling it', async () => {
		const probe = await mount()
		probe.list()!.scrollToOffset({ offset: 3 * ROW, animated: false })
		await waitFor(() => expect(probe.offset.current).toBeCloseTo(3 * ROW, 0))
		await waitFor(() => expect(handles.get('row-5')).toBeTruthy())
		await drag('row-5', -(ROW + 10))
		await waitFor(() => expect(probe.onReorder).toHaveBeenCalledTimes(1), { timeout: 3000 })
		const event = probe.onReorder.mock.calls[0]![0]
		expect(event.fromIndex).toBe(5)
		expect(event.toIndex).toBe(4)
		expect(probe.onPan).not.toHaveBeenCalled()
		expect(probe.offset.current).toBeCloseTo(3 * ROW, 0)
	})

	it('shows the rows that move aside while a row is held', async () => {
		await mount()
		const row1 = handles.get('row-1')!.getFrameInWindow()
		const finger = await hold('row-0', 2 * ROW)
		await new Promise((resolve) => setTimeout(resolve, 1000))
		const colors = await colorsAt(row1.x + 250, row1.y - ROW / 2, row1.y + ROW / 2)
		await lift(finger)
		expect(colors[0]).toBe(BLUE)
		expect(colors.at(-1)).toBe(RED)
	})
})
