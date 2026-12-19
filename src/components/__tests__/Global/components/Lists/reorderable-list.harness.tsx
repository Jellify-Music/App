import { useState } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, Text, View, type ViewRef } from 'nitro-ui-renderer'
import ReorderableList, {
	ReorderHandle,
	type ReorderEvent,
} from '../../../../Global/components/Lists/reorderable-list'
import {
	recognizerOf,
	recordPresses,
	stopRecordingPresses,
} from '../../../../../__tests__/support/press'

const ROW = 50
const HANDLE = 40

const rows = Array.from({ length: 12 }, (_, index) => ({ Id: `row-${index}` }))

const frames = new Map<string, Set<ViewRef>>()

function viewOf(id: string) {
	const views = [...(frames.get(id) ?? [])]
	expect(views).toHaveLength(1)
	return views[0]!
}

function Row({ id, height = ROW }: { id: string; height?: number }) {
	return (
		<View
			ref={(view) => {
				if (!view) return
				const views = frames.get(id) ?? new Set()
				views.add(view)
				frames.set(id, views)
				return () => {
					views.delete(view)
				}
			}}
			layout={{ height, flexDirection: 'row', alignItems: 'center' }}>
			<ReorderHandle layout={{ width: HANDLE, height }} />
			<Text>{id}</Text>
		</View>
	)
}

async function mount(
	onReorder: (event: ReorderEvent<(typeof rows)[number]>) => void,
	rowHeight = ROW,
	headerHeight = 0,
	data = rows,
) {
	frames.clear()
	recordPresses()
	let box: ViewRef | null = null
	await render(
		<View
			ref={(view) => {
				box = view
			}}
			layout={{ width: 300, height: 400 }}>
			<ReorderableList
				data={data}
				keyExtractor={(item) => item.Id}
				estimatedItemSize={ROW}
				ListHeaderComponent={
					headerHeight > 0 ? <View layout={{ height: headerHeight }} /> : undefined
				}
				renderItem={({ item }) => <Row id={item.Id} height={rowHeight} />}
				onReorder={onReorder}
			/>
		</View>,
	)
	await waitFor(() => expect(frames.get('row-3')).toBeTruthy())
	return box!
}

function touch(box: ViewRef, x: number, y: number) {
	const recognizer = recognizerOf('')
	let at = { x, y }
	Object.defineProperty(recognizer, 'location', { value: () => at, configurable: true })
	const send = (state: GestureRecognizerState) =>
		recognizer.onLongPress?.({ state } as unknown as typeof recognizer, box)
	return {
		shouldBegin: () => recognizer.gestureRecognizerShouldBegin?.(recognizer, box),
		begin: () => send(GestureRecognizerState.Began),
		move: (nextY: number) => {
			at = { x, y: nextY }
			send(GestureRecognizerState.Changed)
		},
		end: () => send(GestureRecognizerState.Ended),
	}
}

describe('ReorderableList', () => {
	it('reports from and to after a long press on a handle and a drag over two rows', async () => {
		const onReorder = fn((_: ReorderEvent<(typeof rows)[number]>) => {})
		const box = await mount(onReorder)
		const startY = 2 * ROW + ROW / 2
		const drag = touch(box, HANDLE / 2, startY)
		expect(drag.shouldBegin()).toBe(true)
		drag.begin()
		drag.move(startY + 20)
		drag.move(startY + 2 * ROW)
		drag.end()
		await waitFor(() => expect(onReorder).toHaveBeenCalledTimes(1), { timeout: 3000 })
		const event = onReorder.mock.calls[0]![0]
		expect(event.fromIndex).toBe(2)
		expect(event.toIndex).toBe(4)
		expect(event.fromItem.Id).toBe('row-2')
		expect(event.toItem.Id).toBe('row-3')
		expect(event.data.map((row) => row.Id).slice(0, 6)).toEqual([
			'row-0',
			'row-1',
			'row-3',
			'row-4',
			'row-2',
			'row-5',
		])
		stopRecordingPresses()
	})

	it('moves rows taller than the estimate by their own height', async () => {
		const onReorder = fn((_: ReorderEvent<(typeof rows)[number]>) => {})
		const tall = 80
		const box = await mount(onReorder, tall)
		const startY = tall + tall / 2
		const drag = touch(box, HANDLE / 2, startY)
		drag.begin()
		drag.move(startY + 20)
		drag.move(startY + 2 * tall)
		drag.end()
		await waitFor(() => expect(onReorder).toHaveBeenCalledTimes(1), { timeout: 3000 })
		expect(onReorder.mock.calls[0]![0].fromIndex).toBe(1)
		expect(onReorder.mock.calls[0]![0].toIndex).toBe(3)
		stopRecordingPresses()
	})

	it('drops rows taller than the estimate under the finger after auto-scrolling', async () => {
		const onReorder = fn((_: ReorderEvent<(typeof rows)[number]>) => {})
		const tall = 80
		const header = 200
		const box = await mount(onReorder, tall, header)
		const startY = header + tall / 2
		const drag = touch(box, HANDLE / 2, startY)
		drag.begin()
		drag.move(startY + 20)
		drag.move(380)
		// The list scrolls to its end, and the last row moves up one row to make room for the hover.
		await waitFor(
			() => {
				const last = viewOf('row-11').getFrameInWindow()
				expect(last.y + last.height - box.getFrameInWindow().y).toBeCloseTo(400 - tall, 0)
			},
			{ timeout: 10000 },
		)
		drag.end()
		await waitFor(() => expect(onReorder).toHaveBeenCalledTimes(1), { timeout: 3000 })
		expect(onReorder.mock.calls[0]![0].fromIndex).toBe(0)
		expect(onReorder.mock.calls[0]![0].toIndex).toBe(11)
		stopRecordingPresses()
	})

	it('drops under the finger after auto-scrolling through rows that mounted during the drag', async () => {
		const onReorder = fn((_: ReorderEvent<(typeof rows)[number]>) => {})
		const long = Array.from({ length: 60 }, (_, index) => ({ Id: `row-${index}` }))
		const box = await mount(onReorder, ROW, 0, long)
		const startY = ROW + ROW / 2
		const drag = touch(box, HANDLE / 2, startY)
		drag.begin()
		drag.move(startY + 20)
		drag.move(390)
		await waitFor(() => expect(frames.get('row-59')).toBeTruthy(), { timeout: 20000 })
		await waitFor(
			() => {
				const last = viewOf('row-59').getFrameInWindow()
				expect(last.y + last.height - box.getFrameInWindow().y).toBeCloseTo(400 - ROW, 0)
			},
			{ timeout: 10000 },
		)
		drag.end()
		await waitFor(() => expect(onReorder).toHaveBeenCalledTimes(1), { timeout: 3000 })
		expect(onReorder.mock.calls[0]![0].fromIndex).toBe(1)
		expect(onReorder.mock.calls[0]![0].toIndex).toBe(59)
		stopRecordingPresses()
	}, 60000)

	it('does not begin a press that is not on a handle', async () => {
		const onReorder = fn((_: ReorderEvent<(typeof rows)[number]>) => {})
		const box = await mount(onReorder)
		const drag = touch(box, HANDLE + 80, ROW + ROW / 2)
		expect(drag.shouldBegin()).toBe(false)
		stopRecordingPresses()
	})

	it('does not reorder when the drag ends where it started', async () => {
		const onReorder = fn((_: ReorderEvent<(typeof rows)[number]>) => {})
		const box = await mount(onReorder)
		const startY = ROW + ROW / 2
		const drag = touch(box, HANDLE / 2, startY)
		drag.begin()
		drag.move(startY + 3)
		drag.end()
		await new Promise((resolve) => setTimeout(resolve, 600))
		expect(onReorder).not.toHaveBeenCalled()
		stopRecordingPresses()
	})
})

describe('ReorderableList after a drop', () => {
	it('shows every row in its new slot, visible and unshifted', async () => {
		frames.clear()
		recordPresses()
		let box: ViewRef | null = null
		function Harness() {
			const [data, setData] = useState(rows)
			return (
				<View
					ref={(view) => {
						box = view
					}}
					layout={{ width: 300, height: 400 }}>
					<ReorderableList
						data={data}
						keyExtractor={(item) => item.Id}
						estimatedItemSize={ROW}
						renderItem={({ item }) => <Row id={item.Id} />}
						onReorder={({ data: next }) => setData(next)}
					/>
				</View>
			)
		}
		await render(<Harness />)
		await waitFor(() => expect(frames.get('row-4')).toBeTruthy())
		const startY = 4 * ROW + ROW / 2
		const drag = touch(box!, HANDLE / 2, startY)
		drag.begin()
		drag.move(startY - 20)
		drag.move(startY - 3 * ROW)
		drag.end()
		await new Promise((resolve) => setTimeout(resolve, 1500))
		const order = ['row-0', 'row-4', 'row-1', 'row-2', 'row-3', 'row-5']
		order.forEach((id, slot) => {
			const view = viewOf(id)
			expect(view.opacity).toBe(1)
			expect(view.translation.y).toBe(0)
			const top = viewOf('row-0').getFrameInWindow().y
			expect(Math.abs(view.getFrameInWindow().y - (top + slot * ROW))).toBeLessThan(4)
		})
		stopRecordingPresses()
	})

	it('reorders again when a second drag starts right after the first drop', async () => {
		frames.clear()
		recordPresses()
		let box: ViewRef | null = null
		const order: string[][] = []
		function Harness() {
			const [data, setData] = useState(rows)
			return (
				<View
					ref={(view) => {
						box = view
					}}
					layout={{ width: 300, height: 400 }}>
					<ReorderableList
						data={data}
						keyExtractor={(item) => item.Id}
						estimatedItemSize={ROW}
						renderItem={({ item }) => <Row id={item.Id} />}
						onReorder={({ data: next }) => {
							order.push(next.map((row) => row.Id))
							setData(next)
						}}
					/>
				</View>
			)
		}
		await render(<Harness />)
		await waitFor(() => expect(frames.get('row-5')).toBeTruthy())
		const startY = ROW + ROW / 2
		const first = touch(box!, HANDLE / 2, startY)
		first.begin()
		first.move(startY + 20)
		first.move(startY + 3 * ROW)
		first.end()
		await waitFor(() => expect(order).toHaveLength(1), { timeout: 3000 })
		await new Promise((resolve) => setTimeout(resolve, 300))
		const second = touch(box!, HANDLE / 2, startY + 3 * ROW)
		second.begin()
		second.move(startY + 3 * ROW - 20)
		second.move(startY + ROW)
		second.end()
		await waitFor(() => expect(order).toHaveLength(2), { timeout: 3000 })
		expect(order[1]!.slice(0, 5)).toEqual(['row-0', 'row-2', 'row-1', 'row-3', 'row-4'])
		stopRecordingPresses()
	})
})
