import { beforeEach, describe, expect, mock, test } from 'bun:test'
import {
	ReorderController,
	type ReorderHost,
	type ReorderTimers,
	type ReorderView,
} from '../../../../Global/components/Lists/reorder-controller'

type Frame = { x: number; y: number; width: number; height: number }

function fakeView(frame: Frame) {
	const state = {
		frame,
		ty: 0,
		scale: 1,
		opacity: 1,
		animated: [] as string[],
		stopped: 0,
		measures: 0,
	}
	const animator = (kind: string, changes: () => void) => {
		state.animated.push(kind)
		changes()
		return { startAnimation: () => {}, stopAnimation: () => void state.stopped++ }
	}
	const view = {
		get opacity() {
			return state.opacity
		},
		set opacity(value: number) {
			state.opacity = value
		},
		translation: { x: 0, y: 0, z: 0 },
		setTranslation: (_x: number, y: number) => {
			state.ty = y
		},
		setScale: (x: number) => {
			state.scale = x
		},
		getFrameInWindow: () => {
			state.measures++
			return state.frame
		},
		animate: (_d: number, _c: number, changes: () => void) => animator('timing', changes),
		animateSpring: (_d: number, _r: number, changes: () => void) => animator('spring', changes),
	}
	return { view: view as unknown as ReorderView, state }
}

class ManualTimers {
	now = 0
	private id = 0
	private tasks = new Map<number, { at: number; fn: () => void; every?: number }>()
	api = {
		setTimeout: (fn: () => void, ms = 0) => {
			this.tasks.set(++this.id, { at: this.now + ms, fn })
			return this.id
		},
		setInterval: (fn: () => void, ms: number) => {
			this.tasks.set(++this.id, { at: this.now + ms, fn, every: ms })
			return this.id
		},
		clearTimeout: (id: number) => void this.tasks.delete(id),
		clearInterval: (id: number) => void this.tasks.delete(id),
	} as unknown as ReorderTimers

	advance(ms: number) {
		const end = this.now + ms
		for (;;) {
			const next = [...this.tasks]
				.filter(([, t]) => t.at <= end)
				.sort((a, b) => a[1].at - b[1].at)[0]
			if (!next) break
			const [id, task] = next
			this.now = task.at
			if (task.every) task.at += task.every
			else this.tasks.delete(id)
			task.fn()
		}
		this.now = end
	}
}

const ROW = 50
const CONTAINER_TOP = 100
const items = ['a', 'b', 'c', 'd', 'e', 'f']

function setup(
	count = items.length,
	opts: { reducedMotion?: boolean; rowHeight?: number; heights?: number[] } = {},
) {
	const timers = new ManualTimers()
	const data = items.slice(0, count)
	const height = opts.rowHeight ?? ROW
	const host = {
		data: () => data,
		hoverStyle: () => ({ opacity: 0.9, scale: 1.05 }),
		reducedMotion: () => opts.reducedMotion ?? false,
		showHover: mock((_: number | null) => {}),
		scrollToOffset: mock((_: number) => {}),
		onReorder: mock((_: unknown) => {}),
		onDragStart: mock((_: unknown) => {}),
		onDragEnd: mock((_: unknown) => {}),
	}
	const controller = new ReorderController<string>(timers.api)
	controller.setHost(host as ReorderHost<string>)
	const container = fakeView({ x: 0, y: CONTAINER_TOP, width: 300, height: 300 })
	controller.setContainer(container.view)
	const heights = opts.heights ?? data.map(() => height)
	const tops = heights.map((_, i) => heights.slice(0, i).reduce((sum, h) => sum + h, 0))
	const rows = data.map((_, i) => {
		const row = fakeView({ x: 0, y: CONTAINER_TOP + tops[i]!, width: 300, height: heights[i]! })
		return { ...row, unregister: controller.registerRow(i, row.view) }
	})
	const hover = fakeView({ x: 0, y: 0, width: 300, height })
	/** Scrolls the list: rows move up by `offset`, then the list reports it. */
	const scrollTo = (offset: number, contentLength = 1200) => {
		rows.forEach((row, i) => {
			row.state.frame = { ...row.state.frame, y: CONTAINER_TOP + tops[i]! - offset }
		})
		controller.onScroll({ offset, contentLength, viewportLength: 300 })
	}
	return { controller, host, rows, hover, timers, container, scrollTo }
}

const middleOf = (row: number) => row * ROW + ROW / 2

describe('ReorderController drag', () => {
	let ctx: ReturnType<typeof setup>
	beforeEach(() => {
		ctx = setup()
	})

	test('begin lifts the row into the hover copy under the finger', () => {
		const { controller, host, rows, hover } = ctx
		expect(controller.begin(2, middleOf(2))).toBe(true)
		expect(host.showHover).toHaveBeenCalledWith(2)
		expect(host.onDragStart).toHaveBeenCalledWith({ index: 2, item: 'c' })
		controller.setHoverView(hover.view)
		expect(rows[2]?.state.opacity).toBe(0)
		expect(hover.state.ty).toBe(2 * ROW)
		expect(hover.state.scale).toBe(1.05)
		expect(hover.state.opacity).toBe(0.9)
		controller.update(middleOf(2) + 20)
		expect(hover.state.ty).toBe(2 * ROW + 20)
	})

	test('ignores moves under the jitter threshold', () => {
		const { controller, rows, hover } = ctx
		controller.begin(2, middleOf(2))
		controller.setHoverView(hover.view)
		controller.update(middleOf(2) + 4)
		expect(rows.every((r) => r.state.ty === 0)).toBe(true)
		controller.update(middleOf(2) + 30)
		expect(rows[3]?.state.ty).toBe(-ROW)
	})

	test('shifts rows with a spring as the hover passes them', () => {
		const { controller, rows, hover } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + 2 * ROW)
		expect(rows.map((r) => r.state.ty)).toEqual([0, 0, -ROW, -ROW, 0, 0])
		expect(rows[2]?.state.animated).toEqual(['spring'])
		controller.update(middleOf(1) - ROW)
		expect(rows.map((r) => r.state.ty)).toEqual(
			[0, 0, 0, 0, 0, 0].map((_, i) => (i === 0 ? ROW : 0)),
		)
	})

	test('slots and shifts follow the measured height of the dragged row', () => {
		const tall = 58.3
		const { controller, rows, hover, host, timers } = setup(6, { rowHeight: tall })
		controller.begin(1, tall * 1.5)
		controller.setHoverView(hover.view)
		controller.update(tall * 4.5)
		expect(rows.map((r) => r.state.ty)).toEqual([0, 0, -tall, -tall, -tall, 0])
		controller.end(false)
		timers.advance(1000)
		expect(hover.state.ty).toBeCloseTo(4 * tall)
		expect(host.onReorder).toHaveBeenCalledWith(
			expect.objectContaining({ fromIndex: 1, toIndex: 4 }),
		)
	})

	test('reduced motion moves rows without animating', () => {
		const reduced = setup(6, { reducedMotion: true })
		reduced.controller.begin(1, middleOf(1))
		reduced.controller.update(middleOf(1) + ROW)
		expect(reduced.rows[2]?.state.ty).toBe(-ROW)
		expect(reduced.rows[2]?.state.animated).toEqual([])
	})

	test('drop snaps the hover to the slot, then reports from and to', () => {
		const { controller, host, hover, timers } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + 2 * ROW)
		controller.end(false)
		expect(host.onDragEnd).toHaveBeenCalledWith({
			index: 1,
			item: 'b',
			toIndex: 3,
			cancelled: false,
		})
		timers.advance(99)
		expect(hover.state.animated).toEqual([])
		timers.advance(1)
		expect(hover.state.animated).toEqual(['timing'])
		expect(hover.state.ty).toBe(3 * ROW)
		expect(host.onReorder).not.toHaveBeenCalled()
		timers.advance(250)
		expect(host.onReorder).toHaveBeenCalledWith({
			data: ['a', 'c', 'd', 'b', 'e', 'f'],
			fromIndex: 1,
			toIndex: 3,
			fromItem: 'b',
			toItem: 'c',
		})
	})

	test('a drop on the same slot snaps back and reports nothing', () => {
		const { controller, host, rows, hover, timers } = ctx
		controller.begin(2, middleOf(2))
		controller.setHoverView(hover.view)
		controller.update(middleOf(2) + ROW)
		controller.update(middleOf(2) + 5)
		controller.end(false)
		timers.advance(350)
		expect(hover.state.ty).toBe(2 * ROW)
		expect(host.onReorder).not.toHaveBeenCalled()
		expect(host.showHover).toHaveBeenLastCalledWith(null)
		expect(rows.every((r) => r.state.opacity === 1 && r.state.ty === 0)).toBe(true)
	})

	test('a cancelled drag still reorders like drax', () => {
		const { controller, host, hover, timers } = ctx
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		controller.update(middleOf(0) + ROW)
		controller.end(true)
		timers.advance(350)
		expect(host.onDragEnd).toHaveBeenCalledWith({
			index: 0,
			item: 'a',
			toIndex: 1,
			cancelled: true,
		})
		expect(host.onReorder).toHaveBeenCalledTimes(1)
	})

	test('rows that appear mid-drag get their shift, and fresh rows after the drop stay put', () => {
		const { controller, hover, timers } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + 2 * ROW)
		const late = fakeView({ x: 0, y: 0, width: 300, height: ROW })
		controller.registerRow(3, late.view)
		expect(late.state.ty).toBe(-ROW)
		const dragged = fakeView({ x: 0, y: 0, width: 300, height: ROW })
		controller.registerRow(1, dragged.view)
		expect(dragged.state.opacity).toBe(0)
		controller.end(false)
		timers.advance(350)
		const moved = fakeView({ x: 0, y: 0, width: 300, height: ROW })
		moved.state.ty = -ROW
		moved.state.opacity = 0
		controller.registerRow(3, moved.view)
		expect(moved.state.ty).toBe(0)
		expect(moved.state.opacity).toBe(1)
	})

	test('settling stops the shift animations still running', () => {
		const { controller, rows, hover, timers } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + 2 * ROW)
		controller.end(false)
		timers.advance(350)
		controller.dataChanged()
		timers.advance(100)
		expect(rows[2]?.state.stopped).toBe(1)
		expect(rows[2]?.state.ty).toBe(0)
	})

	test('settles rows whose cells took their new index before the old cell let go of it, mid-spring', () => {
		const { controller, rows, hover, timers } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + 2 * ROW)
		controller.end(false)
		timers.advance(350)
		expect(rows[2]?.state.ty).toBe(-ROW)
		for (const [from, to] of [
			[2, 1],
			[3, 2],
			[1, 3],
		] as const) {
			rows[from]!.unregister()
			controller.registerRow(to, rows[from]!.view)
		}
		rows[2]!.state.ty = -ROW
		rows[3]!.state.ty = -ROW
		controller.dataChanged()
		timers.advance(100)
		expect(rows[2]?.state.ty).toBe(0)
		expect(rows[3]?.state.ty).toBe(0)
	})

	test('keeps the hover until the data changes, then settles', () => {
		const { controller, host, rows, hover, timers } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + ROW)
		controller.end(false)
		timers.advance(350)
		expect(host.showHover).not.toHaveBeenLastCalledWith(null)
		controller.dataChanged()
		timers.advance(32)
		expect(host.showHover).toHaveBeenLastCalledWith(null)
		expect(rows.every((r) => r.state.opacity === 1 && r.state.ty === 0)).toBe(true)
	})

	test('settles after a second when the data never changes', () => {
		const { controller, host, hover, timers } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + ROW)
		controller.end(false)
		timers.advance(350 + 999)
		expect(host.showHover).not.toHaveBeenLastCalledWith(null)
		timers.advance(1)
		expect(host.showHover).toHaveBeenLastCalledWith(null)
	})

	test('a data change during the drag abandons it', () => {
		const { controller, host, rows, hover } = ctx
		controller.begin(1, middleOf(1))
		controller.setHoverView(hover.view)
		controller.update(middleOf(1) + ROW)
		controller.dataChanged()
		expect(host.showHover).toHaveBeenLastCalledWith(null)
		expect(controller.dragging).toBe(false)
		expect(rows.every((r) => r.state.opacity === 1 && r.state.ty === 0)).toBe(true)
		controller.end(false)
		expect(host.onReorder).not.toHaveBeenCalled()
	})
})

describe('ReorderController auto-scroll', () => {
	const scrollEvent = (offset: number) => ({ offset, contentLength: 1200, viewportLength: 300 })

	test('scrolls 20% of the viewport every 250 ms near the bottom and stops when the finger leaves', () => {
		const { controller, host, hover, timers } = setup()
		controller.onScroll(scrollEvent(0))
		controller.begin(2, middleOf(2))
		controller.setHoverView(hover.view)
		controller.update(middleOf(2) + 160)
		expect(host.scrollToOffset).toHaveBeenCalledTimes(1)
		expect(host.scrollToOffset).toHaveBeenLastCalledWith(60)
		controller.onScroll(scrollEvent(60))
		timers.advance(250)
		expect(host.scrollToOffset).toHaveBeenLastCalledWith(120)
		controller.onScroll(scrollEvent(120))
		controller.update(middleOf(2))
		timers.advance(500)
		expect(host.scrollToOffset).toHaveBeenCalledTimes(2)
	})

	test('scrolls back near the top and not past the start', () => {
		const { controller, host, hover, timers } = setup()
		controller.onScroll(scrollEvent(100))
		controller.begin(2, middleOf(2))
		controller.setHoverView(hover.view)
		controller.update(middleOf(2) - 110)
		expect(host.scrollToOffset).toHaveBeenLastCalledWith(40)
		controller.onScroll(scrollEvent(40))
		timers.advance(250)
		expect(host.scrollToOffset).toHaveBeenLastCalledWith(0)
		controller.onScroll(scrollEvent(0))
		timers.advance(250)
		expect(host.scrollToOffset).toHaveBeenCalledTimes(2)
	})

	test('the slot follows the rows under the hover while the finger is still', () => {
		const { controller, rows, hover, scrollTo } = setup()
		scrollTo(0)
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		controller.update(middleOf(0) + 100)
		expect(rows.map((r) => r.state.ty)).toEqual([0, -ROW, -ROW, 0, 0, 0])
		scrollTo(100)
		expect(rows.map((r) => r.state.ty)).toEqual([0, -ROW, -ROW, -ROW, -ROW, 0])
	})

	test('the slot comes from the rows on screen, not from the reported offset', () => {
		const { controller, rows, hover, scrollTo, host, timers } = setup()
		scrollTo(0)
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		controller.update(middleOf(4))
		scrollTo(50)
		// A list that estimates its offset reports less than the rows really moved.
		controller.onScroll(scrollEvent(20))
		expect(rows.map((r) => r.state.ty)).toEqual([0, -ROW, -ROW, -ROW, -ROW, -ROW])
		controller.end(false)
		timers.advance(350)
		expect(host.onReorder).toHaveBeenCalledWith(
			expect.objectContaining({ fromIndex: 0, toIndex: 5 }),
		)
	})

	test('begin measures the dragged row and the container, and moves measure rows near the finger once', () => {
		const { controller, rows, hover, scrollTo, container } = setup()
		scrollTo(0)
		const measures = () => rows.reduce((sum, r) => sum + r.state.measures, 0)
		const rowsBefore = measures()
		const containerBefore = container.state.measures
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		expect(measures() - rowsBefore).toBe(1)
		expect(container.state.measures - containerBefore).toBe(1)
		controller.update(middleOf(0) + 20)
		controller.update(middleOf(0) + 30)
		const settled = measures()
		expect(settled).toBeLessThan(rowsBefore + 4)
		for (let y = middleOf(0) + 10; y < middleOf(0) + 20; y += 2) controller.update(y)
		expect(measures()).toBe(settled)
		expect(container.state.measures - containerBefore).toBe(1)
	})

	test('a scroll event measures one row once the rows near the finger are known', () => {
		const { controller, rows, hover, scrollTo } = setup()
		scrollTo(0)
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		controller.update(middleOf(0) + 100)
		const measures = () => rows.reduce((sum, r) => sum + r.state.measures, 0)
		for (let y = middleOf(0) + 90; y < middleOf(0) + 110; y += 4) controller.update(y)
		const before = measures()
		scrollTo(40)
		expect(measures()).toBeLessThanOrEqual(before + 3)
		const afterScroll = measures()
		scrollTo(40)
		expect(measures()).toBe(afterScroll + 1)
		expect(rows.map((r) => r.state.ty)).toEqual([0, -ROW, -ROW, -ROW, 0, 0])
	})

	test('measures a row that registers during the drag and forgets one that unregisters', () => {
		const { controller, rows, hover, scrollTo, host, timers } = setup(4)
		scrollTo(0)
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		rows[3]!.unregister()
		scrollTo(100)
		const late = fakeView({ x: 0, y: CONTAINER_TOP + 3 * ROW - 100, width: 300, height: ROW })
		controller.registerRow(3, late.view)
		controller.update(middleOf(3) - 100)
		expect(late.state.measures).toBe(1)
		controller.update(middleOf(3) - 100 + 3)
		expect(late.state.measures).toBe(1)
		controller.end(false)
		timers.advance(350)
		expect(host.onReorder).toHaveBeenCalledWith(
			expect.objectContaining({ fromIndex: 0, toIndex: 3 }),
		)
	})

	test('ignores a registered row that left the screen and keeps a stale frame', () => {
		const { controller, rows, hover, scrollTo, timers, host } = setup()
		scrollTo(0)
		controller.begin(0, middleOf(0))
		controller.setHoverView(hover.view)
		const stale = rows[0]!.state.frame
		scrollTo(100)
		rows[0]!.state.frame = stale
		controller.update(middleOf(0) + 160)
		controller.end(false)
		timers.advance(350)
		expect(host.onReorder).toHaveBeenCalledWith(
			expect.objectContaining({ fromIndex: 0, toIndex: 5 }),
		)
	})

	test('measures again in the next drag', () => {
		const { controller, rows, timers } = setup()
		controller.begin(0, middleOf(0))
		controller.end(true)
		timers.advance(1000)
		const before = rows[0]!.state.measures
		controller.begin(0, middleOf(0))
		expect(rows[0]!.state.measures).toBe(before + 1)
	})

	test('stops scrolling on drop', () => {
		const { controller, host, hover, timers } = setup()
		controller.onScroll(scrollEvent(0))
		controller.begin(2, middleOf(2))
		controller.setHoverView(hover.view)
		controller.update(middleOf(2) + 160)
		controller.end(false)
		timers.advance(1000)
		expect(host.scrollToOffset).toHaveBeenCalledTimes(1)
	})
})

describe('ReorderController with rows of different heights', () => {
	const heights = [50, 80, 50, 120, 50, 50]

	test('the slot is the row whose measured frame holds the hover center', () => {
		const { controller, rows, hover } = setup(6, { heights })
		controller.begin(0, 25)
		controller.setHoverView(hover.view)
		// Rows start at 0, 50, 130, 180, 300 and 350.
		controller.update(25 + 130)
		expect(rows.map((r) => r.state.ty)).toEqual([0, -50, -50, 0, 0, 0])
		controller.update(25 + 190)
		expect(rows.map((r) => r.state.ty)).toEqual([0, -50, -50, -50, 0, 0])
	})

	test('dropping below the dragged row lines its bottom up with the slot row', () => {
		const { controller, hover, host, timers } = setup(6, { heights })
		controller.begin(0, 25)
		controller.setHoverView(hover.view)
		controller.update(25 + 190)
		controller.end(false)
		timers.advance(350)
		expect(hover.state.ty).toBe(180 + 120 - 50)
		expect(host.onReorder).toHaveBeenCalledWith(
			expect.objectContaining({ fromIndex: 0, toIndex: 3 }),
		)
	})

	test('dropping above the dragged row puts it at the slot row', () => {
		const { controller, hover, host, timers } = setup(6, { heights })
		controller.begin(4, 325)
		controller.setHoverView(hover.view)
		controller.update(325 - 170)
		controller.end(false)
		timers.advance(350)
		expect(hover.state.ty).toBe(130)
		expect(host.onReorder).toHaveBeenCalledWith(
			expect.objectContaining({ fromIndex: 4, toIndex: 2 }),
		)
	})

	test('past the rows on screen it counts rows as tall as the dragged one', () => {
		const { controller, rows, hover, host } = setup(6)
		rows[4]!.unregister()
		rows[5]!.unregister()
		controller.begin(0, 25)
		controller.setHoverView(hover.view)
		controller.update(25 + 260)
		expect(rows.slice(0, 4).map((r) => r.state.ty)).toEqual([0, -ROW, -ROW, -ROW])
		controller.end(false)
		expect(host.onDragEnd).toHaveBeenCalledWith(expect.objectContaining({ toIndex: 5 }))
	})
})

describe('ReorderController handles', () => {
	test('finds the row whose handle is under the touch, including hit slop', () => {
		const { controller } = setup()
		const handle = fakeView({ x: 10, y: CONTAINER_TOP + 2 * ROW + 10, width: 20, height: 30 })
		const unregister = controller.registerHandle(2, handle.view, 5)
		expect(controller.handleAt(20, 2 * ROW + 20)).toBe(2)
		expect(controller.handleAt(6, 2 * ROW + 20)).toBe(2)
		expect(controller.handleAt(4, 2 * ROW + 20)).toBeUndefined()
		expect(controller.handleAt(20, 3 * ROW + 20)).toBeUndefined()
		unregister()
		expect(controller.handleAt(20, 2 * ROW + 20)).toBeUndefined()
	})

	test('keeps a handle that another cell registered before the old one let go of the index', () => {
		const { controller } = setup()
		const old = fakeView({ x: 10, y: CONTAINER_TOP + 2 * ROW + 10, width: 20, height: 30 })
		const unregisterOld = controller.registerHandle(2, old.view)
		const moved = fakeView({ x: 10, y: CONTAINER_TOP + 2 * ROW + 10, width: 20, height: 30 })
		controller.registerHandle(2, moved.view)
		unregisterOld()
		expect(controller.handleAt(20, 2 * ROW + 20)).toBe(2)
	})
})
