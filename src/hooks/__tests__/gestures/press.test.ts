import { describe, expect, mock, test } from 'bun:test'
import { createLongPressMachine, createTapMachine } from '../../gestures/press'
import { GestureGroup } from '../../gestures/arbiter'
import { createPanMachine } from '../../gestures/pan'

describe('tap machine', () => {
	test('tap fires begin, activate, deactivate and finalize', () => {
		const o = { onBegin: mock(), onActivate: mock(), onDeactivate: mock(), onFinalize: mock() }
		const m = createTapMachine(() => o)
		m.handle('began')
		expect(o.onBegin).toHaveBeenCalledTimes(1)
		m.handle('ended')
		expect(o.onActivate).toHaveBeenCalledTimes(1)
		expect(o.onDeactivate.mock.calls[0]?.[0].canceled).toBe(false)
		expect(o.onFinalize.mock.calls[0]?.[0].canceled).toBe(false)
	})

	test('releases the scroll view after a tap activates', () => {
		const order: string[] = []
		const o = { onDeactivate: mock(() => order.push('deactivate')) }
		const m = createTapMachine(
			() => o,
			1,
			() => order.push('release'),
		)
		m.handle('began')
		expect(order).toEqual([])
		m.handle('ended')
		expect(order).toEqual(['deactivate', 'release'])
	})

	test('keeps the scroll view when a tap is cancelled or loses to a long press', () => {
		const release = mock()
		const cancelled = createTapMachine(() => ({}), 1, release)
		cancelled.handle('began')
		cancelled.handle('cancelled')
		const t = createTapMachine(() => ({}), 1, release)
		const l = createLongPressMachine(() => ({}))
		new GestureGroup('competing', [l.leaf, t.leaf])
		t.handle('began')
		l.handle('began')
		t.handle('ended')
		expect(release).not.toHaveBeenCalled()
	})

	test('cancel finalizes as canceled without activating', () => {
		const o = { onActivate: mock(), onDeactivate: mock(), onFinalize: mock() }
		const m = createTapMachine(() => o)
		m.handle('began')
		m.handle('cancelled')
		expect(o.onActivate).not.toHaveBeenCalled()
		expect(o.onDeactivate).not.toHaveBeenCalled()
		expect(o.onFinalize.mock.calls[0]?.[0].canceled).toBe(true)
	})

	test('is cancelled when a competing long press activates', () => {
		const tap = { onActivate: mock(), onFinalize: mock() }
		const press = { onActivate: mock(), onFinalize: mock() }
		const t = createTapMachine(() => tap)
		const l = createLongPressMachine(() => press)
		new GestureGroup('competing', [l.leaf, t.leaf])
		t.handle('began')
		l.handle('began')
		expect(press.onActivate).toHaveBeenCalledTimes(1)
		expect(tap.onFinalize.mock.calls[0]?.[0].canceled).toBe(true)
		t.handle('ended')
		expect(tap.onActivate).not.toHaveBeenCalled()
	})

	test('a press held from touch down is cancelled when a competing pan activates', () => {
		const press = { onBegin: mock(), onDeactivate: mock(), onFinalize: mock() }
		const swipe = { onDeactivate: mock() }
		const t = createTapMachine(() => press)
		const p = createPanMachine(() => swipe)
		new GestureGroup('competing', [p.leaf, t.leaf])
		const at = (translationX: number) => ({
			translationX,
			translationY: 0,
			velocityX: 0,
			velocityY: 0,
			x: 0,
			y: 0,
		})
		t.handle('began')
		expect(press.onBegin).toHaveBeenCalledTimes(1)
		p.handle('began', at(-10))
		expect(press.onFinalize.mock.calls[0]?.[0].canceled).toBe(true)
		t.handle('ended')
		p.handle('ended', at(-150))
		expect(press.onDeactivate).not.toHaveBeenCalled()
		expect(swipe.onDeactivate.mock.calls[0]?.[0]).toMatchObject({
			translationX: -150,
			canceled: false,
		})
	})

	test('single tap defers behind a double tap and is cancelled by it', async () => {
		const single = { onActivate: mock(), onFinalize: mock() }
		const double = { numberOfTaps: 2, onActivate: mock(), onFinalize: mock() }
		const s = createTapMachine(() => single)
		const d = createTapMachine(() => double, double.numberOfTaps)
		new GestureGroup('exclusive', [d.leaf, s.leaf])
		s.handle('began')
		s.handle('ended')
		expect(single.onActivate).not.toHaveBeenCalled()
		d.handle('began')
		d.handle('ended')
		expect(double.onActivate).toHaveBeenCalledTimes(1)
		await Bun.sleep(350)
		expect(single.onActivate).not.toHaveBeenCalled()
		expect(single.onFinalize.mock.calls[0]?.[0].canceled).toBe(true)
	})

	test('single tap fires after the delay when no double tap follows', async () => {
		const single = { onActivate: mock() }
		const double = { numberOfTaps: 2 }
		const s = createTapMachine(() => single)
		const d = createTapMachine(() => double, double.numberOfTaps)
		new GestureGroup('exclusive', [d.leaf, s.leaf])
		s.handle('began')
		s.handle('ended')
		await Bun.sleep(350)
		expect(single.onActivate).toHaveBeenCalledTimes(1)
	})
})

describe('long press machine', () => {
	test('activates on begin and deactivates on release', () => {
		const o = {
			onActivate: mock(),
			onDeactivate: mock(),
			onFinalize: mock(),
			onTouchesCancel: mock(),
		}
		const m = createLongPressMachine(() => o)
		m.handle('began')
		expect(o.onActivate).toHaveBeenCalledTimes(1)
		m.handle('ended')
		expect(o.onDeactivate).toHaveBeenCalledTimes(1)
		expect(o.onTouchesCancel).not.toHaveBeenCalled()
		expect(o.onFinalize.mock.calls[0]?.[0].canceled).toBe(false)
	})

	test('cancel reports touches cancelled', () => {
		const o = { onDeactivate: mock(), onFinalize: mock(), onTouchesCancel: mock() }
		const m = createLongPressMachine(() => o)
		m.handle('began')
		m.handle('cancelled')
		expect(o.onTouchesCancel).toHaveBeenCalledTimes(1)
		expect(o.onDeactivate).not.toHaveBeenCalled()
	})

	test('reports touch locations on begin and on each update after activation', () => {
		const o = { onBegin: mock(), onUpdate: mock(), onFinalize: mock() }
		const m = createLongPressMachine(() => o)
		m.handle('changed', undefined, { x: 1, y: 1 })
		expect(o.onUpdate).not.toHaveBeenCalled()
		m.handle('began', undefined, { x: 4, y: 10 })
		m.handle('changed', undefined, { x: 5, y: 42 })
		m.handle('ended', undefined, { x: 5, y: 60 })
		expect(o.onBegin.mock.calls[0]?.[0]).toMatchObject({ x: 4, y: 10 })
		expect(o.onUpdate.mock.calls[0]?.[0]).toMatchObject({ x: 5, y: 42 })
		expect(o.onFinalize.mock.calls[0]?.[0]).toMatchObject({ x: 5, y: 60, canceled: false })
	})
})

describe('tap location', () => {
	test('passes the release location to every callback', () => {
		const o = { onBegin: mock(), onDeactivate: mock() }
		const m = createTapMachine(() => o)
		m.handle('began', undefined, { x: 3, y: 7 })
		m.handle('ended', undefined, { x: 3, y: 7 })
		expect(o.onBegin.mock.calls[0]?.[0]).toMatchObject({ x: 3, y: 7 })
		expect(o.onDeactivate.mock.calls[0]?.[0]).toMatchObject({ x: 3, y: 7 })
	})
})

describe('long press shouldBegin', () => {
	test('is asked with the touch location and can veto the press', () => {
		const shouldBegin = mock((e: { x: number }) => e.x < 10)
		const m = createLongPressMachine(() => ({ shouldBegin }))
		const at = (x: number) => ({
			translationX: 0,
			translationY: 0,
			velocityX: 0,
			velocityY: 0,
			x,
			y: 0,
		})
		expect(m.shouldBegin(at(5))).toBe(true)
		expect(m.shouldBegin(at(20))).toBe(false)
		expect(shouldBegin).toHaveBeenCalledTimes(2)
		expect(createLongPressMachine(() => ({ enabled: false })).shouldBegin(at(5))).toBe(false)
		expect(createLongPressMachine(() => ({})).shouldBegin()).toBe(true)
	})
})

describe('callbacks that throw', () => {
	test('a tap whose onActivate throws still finalizes, releases the touch and takes the next tap', () => {
		const release = mock()
		let first = true
		const o = {
			onActivate: mock(() => {
				if (first) {
					first = false
					throw new Error('activate')
				}
			}),
			onDeactivate: mock(),
			onFinalize: mock(),
		}
		const m = createTapMachine(() => o, 1, release)
		const group = new GestureGroup('competing', [m.leaf])
		m.handle('began')
		expect(() => m.handle('ended')).toThrow('activate')
		expect(o.onDeactivate).toHaveBeenCalledTimes(1)
		expect(o.onFinalize).toHaveBeenCalledTimes(1)
		expect(release).toHaveBeenCalledTimes(1)
		expect(group.winner).toBeNull()
		m.handle('began')
		m.handle('ended')
		expect(o.onActivate).toHaveBeenCalledTimes(2)
		expect(o.onFinalize).toHaveBeenCalledTimes(2)
	})

	test('a long press whose onBegin throws still activates and finalizes', () => {
		const o = {
			onBegin: mock(() => {
				throw new Error('begin')
			}),
			onActivate: mock(),
			onFinalize: mock(),
		}
		const m = createLongPressMachine(() => o)
		const group = new GestureGroup('competing', [m.leaf])
		expect(() => m.handle('began')).toThrow('begin')
		expect(o.onActivate).toHaveBeenCalledTimes(1)
		m.handle('ended')
		expect(o.onFinalize).toHaveBeenCalledTimes(1)
		expect(group.winner).toBeNull()
	})
})

describe('stuck press recovery', () => {
	test('a touch that begins while the last never ended finalizes the last as canceled', () => {
		const o = { onFinalize: mock(), onActivate: mock() }
		const m = createTapMachine(() => o)
		m.handle('began')
		m.handle('began')
		expect(o.onFinalize).toHaveBeenCalledTimes(1)
		expect(o.onFinalize.mock.calls[0]?.[0].canceled).toBe(true)
		m.handle('ended')
		expect(o.onActivate).toHaveBeenCalledTimes(1)
	})

	test('a long press that begins while the last never ended releases the arbiter', () => {
		const press = createLongPressMachine(() => ({}))
		const tap = createTapMachine(() => ({}))
		const group = new GestureGroup('competing', [press.leaf, tap.leaf])
		press.handle('began')
		press.handle('began')
		expect(group.winner).toBe(0)
		press.handle('ended')
		expect(group.winner).toBeNull()
	})
})

describe('stale finalize on a new begin', () => {
	test('a throwing stale tap finalize still lets the new tap begin and succeed', () => {
		const o = {
			onBegin: mock(),
			onActivate: mock(),
			onFinalize: mock(() => {
				if (o.onFinalize.mock.calls.length === 1) throw new Error('stale')
			}),
		}
		const m = createTapMachine(() => o)
		m.handle('began')
		expect(() => m.handle('began')).toThrow('stale')
		expect(o.onBegin).toHaveBeenCalledTimes(2)
		m.handle('ended')
		expect(o.onActivate).toHaveBeenCalledTimes(1)
	})

	test('a throwing stale long press finalize still lets the new press activate', () => {
		const o = {
			onActivate: mock(),
			onFinalize: mock(() => {
				if (o.onFinalize.mock.calls.length === 1) throw new Error('stale')
			}),
		}
		const m = createLongPressMachine(() => o)
		new GestureGroup('competing', [m.leaf])
		m.handle('began')
		expect(() => m.handle('began')).toThrow('stale')
		expect(o.onActivate).toHaveBeenCalledTimes(2)
	})
})
