import { describe, expect, mock, test } from 'bun:test'
import { GestureGroup, GestureLeaf } from '../../gestures/arbiter'
import { createPanMachine } from '../../gestures/pan'
import { createLongPressMachine, createTapMachine } from '../../gestures/press'

const at = (translationX: number) => ({
	translationX,
	translationY: 0,
	velocityX: 0,
	velocityY: 0,
	x: 0,
	y: 0,
})

const leaf = (options?: { tap?: boolean; multiTap?: boolean }) => {
	let cancelled = 0
	const node = new GestureLeaf(() => cancelled++, options)
	return { node, cancelled: () => cancelled }
}

describe('arbiter', () => {
	test('competing: first to activate wins and cancels the rest', () => {
		const a = leaf()
		const b = leaf()
		const c = leaf()
		new GestureGroup('competing', [a.node, b.node, c.node])
		expect(b.node.tryActivate()).toBe(true)
		expect(a.cancelled()).toBe(1)
		expect(c.cancelled()).toBe(1)
		expect(b.cancelled()).toBe(0)
		expect(a.node.tryActivate()).toBe(false)
		b.node.release()
		expect(a.node.tryActivate()).toBe(true)
	})

	test('simultaneous: everyone activates', () => {
		const a = leaf()
		const b = leaf()
		new GestureGroup('simultaneous', [a.node, b.node])
		expect(a.node.tryActivate()).toBe(true)
		expect(b.node.tryActivate()).toBe(true)
		expect(a.cancelled() + b.cancelled()).toBe(0)
	})

	test('nested simultaneous inside exclusive competes as one', () => {
		const sheet = leaf()
		const swipe = leaf()
		const tap = leaf({ tap: true })
		const panning = new GestureGroup('simultaneous', [sheet.node, swipe.node])
		new GestureGroup('exclusive', [panning, tap.node])
		expect(swipe.node.tryActivate()).toBe(true)
		expect(sheet.node.tryActivate()).toBe(true)
		expect(tap.cancelled()).toBe(1)
		expect(tap.node.tryActivate()).toBe(false)
		expect(sheet.cancelled()).toBe(0)
	})

	test('single tap waits for a higher-priority multi-tap', () => {
		const pan = leaf()
		const double = leaf({ tap: true, multiTap: true })
		const single = leaf({ tap: true })
		new GestureGroup('exclusive', [pan.node, double.node, single.node])
		expect(single.node.waitsForHigherPriorityTap()).toBe(true)
		expect(double.node.waitsForHigherPriorityTap()).toBe(false)
		expect(pan.node.waitsForHigherPriorityTap()).toBe(false)
	})

	test('a tap in a competing group does not wait', () => {
		const double = leaf({ tap: true, multiTap: true })
		const single = leaf({ tap: true })
		new GestureGroup('competing', [double.node, single.node])
		expect(single.node.waitsForHigherPriorityTap()).toBe(false)
	})
})

describe('stale winners', () => {
	test('a pan that won and lost its end no longer blocks the tap', () => {
		const pan = createPanMachine(() => ({}))
		const activate = mock()
		const t = createTapMachine(() => ({ onActivate: activate }))
		const group = new GestureGroup('competing', [pan.leaf, t.leaf])
		let live = true
		pan.leaf.isLive = () => live
		pan.handle('began', at(0))
		expect(group.winner).toBe(0)
		live = false
		t.handle('began')
		t.handle('ended')
		expect(activate).toHaveBeenCalledTimes(1)
		expect(group.winner).toBeNull()
	})

	test('a pan that is still tracking keeps blocking the tap', () => {
		const pan = createPanMachine(() => ({}))
		const activate = mock()
		const t = createTapMachine(() => ({ onActivate: activate }))
		const group = new GestureGroup('competing', [pan.leaf, t.leaf])
		pan.leaf.isLive = () => true
		pan.handle('began', at(0))
		t.handle('began')
		t.handle('ended')
		expect(activate).not.toHaveBeenCalled()
		expect(group.winner).toBe(0)
	})

	test('the stale pan is cancelled and finalized when its win is dropped', () => {
		const onFinalize = mock()
		const pan = createPanMachine(() => ({ onFinalize }))
		const t = createTapMachine(() => ({}))
		new GestureGroup('competing', [pan.leaf, t.leaf])
		pan.leaf.isLive = () => false
		pan.handle('began', at(0))
		t.handle('began')
		t.handle('ended')
		expect(onFinalize).toHaveBeenCalledTimes(1)
		expect(onFinalize.mock.calls[0]?.[0].canceled).toBe(true)
	})

	test('exclusive groups drop a stale winner too', () => {
		const pan = createPanMachine(() => ({}))
		const double = createTapMachine(() => ({}), 2)
		const single = createTapMachine(() => ({ onActivate: mock() }))
		const group = new GestureGroup('exclusive', [pan.leaf, double.leaf, single.leaf])
		pan.leaf.isLive = () => false
		pan.handle('began', at(0))
		expect(group.winner).toBe(0)
		expect(single.leaf.tryActivate()).toBe(true)
		expect(group.winner).toBe(2)
	})

	test('a nested stale winner is dropped', () => {
		const pan = createPanMachine(() => ({}))
		const press = createLongPressMachine(() => ({}))
		const tap = createTapMachine(() => ({}))
		const inner = new GestureGroup('competing', [pan.leaf, press.leaf])
		const outer = new GestureGroup('exclusive', [inner, tap.leaf])
		pan.leaf.isLive = () => false
		pan.handle('began', at(0))
		expect(outer.winner).toBe(0)
		expect(tap.leaf.tryActivate()).toBe(true)
		expect(outer.winner).toBe(1)
	})
})
