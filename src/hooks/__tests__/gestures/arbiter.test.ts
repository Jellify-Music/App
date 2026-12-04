import { describe, expect, test } from 'bun:test'
import { GestureGroup, GestureLeaf } from '../../gestures/arbiter'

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
