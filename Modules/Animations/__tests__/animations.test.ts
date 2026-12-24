import { describe, expect, test } from 'bun:test'
import { AnimationCurve, type ViewSpec } from 'nitro-ui-renderer'
import { interpolateColor } from '../src/interpolate-color'
import { AnimationControls } from '../src/view'
import { AnimatedStyle, AnimatedValue, type StyleForValue } from '../src/value'
import { animate, transitions } from '../src/transition'

const fade: StyleForValue = (value) => ({ opacity: value })

const fakeView = () => {
	const calls: unknown[][] = []
	const stops: unknown[] = []
	const run = (call: unknown[], changes: () => void) => {
		calls.push(call)
		changes()
		return { startAnimation() {}, stopAnimation: (keep: unknown) => stops.push(keep) }
	}
	const raw = {
		opacity: 1,
		scale: 1,
		cornerRadius: 0,
		background: undefined as number | undefined,
		setBackgroundColor(color?: number) {
			raw.background = color
		},
		translation: { x: 0, y: 0, z: 0 },
		setTranslation(x: number, y: number, z: number) {
			raw.translation = { x, y, z }
		},
		setScale(x: number) {
			raw.scale = x
		},
		animate: (seconds: number, curve: number, changes: () => void) =>
			run(['curve', seconds, curve], changes),
		animateSpring: (seconds: number, damping: number, changes: () => void) =>
			run(['spring', seconds, damping], changes),
		animateCurve: (
			seconds: number,
			x1: number,
			y1: number,
			x2: number,
			y2: number,
			changes: () => void,
		) => run(['bezier', seconds, x1, y1, x2, y2], changes),
	}
	return { view: raw as never as ViewSpec, raw, calls, stops }
}

test('animate picks the native animation for the transition', () => {
	const { view, calls } = fakeView()
	const nothing = () => {}
	animate(view, transitions.fade, nothing)
	animate(view, { duration: 1 }, nothing)
	animate(view, transitions.bouncy, nothing)
	animate(view, { duration: 0.2, bezier: [0.1, 0.2, 0.3, 0.4] }, nothing)
	expect(calls).toEqual([
		['curve', 0.3, AnimationCurve.EaseIn],
		['curve', 1, AnimationCurve.EaseInOut],
		['spring', 0.586, 0.5],
		['bezier', 0.2, 0.1, 0.2, 0.3, 0.4],
	])
})

describe('interpolateColor', () => {
	test('interpolates RGB between stops and clamps', () => {
		const stops = [0, 1]
		const colors = [0xff0000ff, 0x0000ffff]
		expect(interpolateColor(-1, stops, colors)).toBe(0xff0000ff)
		expect(interpolateColor(2, stops, colors)).toBe(0x0000ffff)
		expect(interpolateColor(0.5, stops, colors)).toBe(0xba00baff)
	})

	test('supports multiple stops', () => {
		const colors = [0x000000ff, 0xff0000ff, 0xffffffff]
		expect(interpolateColor(0.5, [0, 1, 2], colors)).toBe(0xba0000ff)
		expect(interpolateColor(1.5, [0, 1, 2], colors)).toBe(0xffbabaff)
	})
})

describe('AnimatedValue', () => {
	test('moves every bound view in one animation', () => {
		const a = fakeView()
		const b = fakeView()
		const value = new AnimatedValue(0)
		value.bind(a.view, fade)
		const unbind = value.bind(b.view, fade)
		expect([a.raw.opacity, b.raw.opacity]).toEqual([0, 0])

		value.animateTo(0.5)
		expect([a.raw.opacity, b.raw.opacity]).toEqual([0.5, 0.5])
		expect(a.calls.length + b.calls.length).toBe(1)

		unbind()
		value.set(1)
		expect([a.raw.opacity, b.raw.opacity]).toEqual([1, 0.5])
	})

	test('a style only changes what it names', () => {
		const { view, raw } = fakeView()
		view.setTranslation(5, 7, 0)
		const x = new AnimatedValue(3)
		new AnimatedStyle(x, (value, on) => ({ translateX: value + on.opacity })).bind(view)
		expect(raw).toMatchObject({ opacity: 1, scale: 1, translation: { x: 4, y: 7 } })
	})

	test('a style can set a background and corner radius', () => {
		const { view, raw } = fakeView()
		new AnimatedStyle(new AnimatedValue(8), (cornerRadius) => ({
			cornerRadius,
			background: '#ff0000',
		})).bind(view)
		expect(raw).toMatchObject({ cornerRadius: 8, background: 0xff0000ff })
	})

	test('a new target or a jump stops the running animation where it is', () => {
		const { view, stops } = fakeView()
		const value = new AnimatedValue(0)
		value.bind(view, fade)
		value.animateTo(1)
		value.animateTo(0)
		value.set(0.5)
		expect(stops).toEqual([true, true])
	})

	test('tells listeners the target and how long it takes to get there', () => {
		const value = new AnimatedValue(0)
		const seen: number[][] = []
		const stop = value.onChange((to, seconds) => seen.push([to, seconds]))
		value.animateTo(120)
		value.animateTo(0, { duration: 0.16 })
		value.set(40)
		value.set(40)
		stop()
		value.set(0)
		expect(seen).toEqual([
			[120, 0.3],
			[0, 0.16],
			[40, 0],
		])
	})
})

describe('AnimationControls', () => {
	test('shows its style on the view it is attached to, and animates changes', () => {
		const { view, raw, calls } = fakeView()
		const controls = new AnimationControls({ opacity: 0, translateY: 25 })
		controls.ref(view)
		expect(raw.opacity).toBe(0)
		expect(raw.translation.y).toBe(25)
		expect(calls).toEqual([])

		controls.animateTo({ opacity: 1, translateY: 0, scale: 0.5 }, transitions.quick)
		expect(raw).toMatchObject({ opacity: 1, scale: 0.5, translation: { x: 0, y: 0 } })
		expect(calls).toEqual([['spring', 0.23, 0.7]])
	})

	test('does not animate to where it already is', () => {
		const { view, calls } = fakeView()
		const controls = new AnimationControls({ opacity: 1 })
		controls.ref(view)
		controls.animateTo({ opacity: 1 })
		expect(calls).toEqual([])
	})

	test('keeps its style when the view is replaced', () => {
		const first = fakeView()
		const second = fakeView()
		const controls = new AnimationControls({ opacity: 0 })
		controls.ref(first.view)
		controls.animateTo({ opacity: 0.5 })
		controls.ref(null)
		expect(first.stops).toEqual([true])
		controls.animateTo({ opacity: 0.8 })
		controls.ref(second.view)
		expect(second.raw.opacity).toBe(0.8)
	})
})
