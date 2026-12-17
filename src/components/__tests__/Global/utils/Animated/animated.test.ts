import { describe, expect, test } from 'bun:test'
import { AnimationCurve } from 'nitro-ui-renderer'
import { interpolateColor } from '../../../../Global/utils/Animated/color'
import { Easing, springParams } from '../../../../Global/utils/Animated/easing'
import {
	AnimatedValue,
	applyOpacity,
	applyTranslateX,
} from '../../../../Global/utils/Animated/animated-value'

const fakeView = () => {
	const calls: { kind: string; seconds: number; curveOrDamping: number }[] = []
	const view = {
		opacity: 1,
		translation: { x: 0, y: 0, z: 0 },
		setTranslation(x: number, y: number, z: number) {
			view.translation = { x, y, z }
		},
		animate(seconds: number, curve: number, changes: () => void) {
			calls.push({ kind: 'timing', seconds, curveOrDamping: curve })
			changes()
			return { startAnimation() {}, stopAnimation() {} }
		},
		animateSpring(seconds: number, damping: number, changes: () => void) {
			calls.push({ kind: 'spring', seconds, curveOrDamping: damping })
			changes()
			return { startAnimation() {}, stopAnimation() {} }
		},
	}
	return { view: view as never as import('nitro-ui-renderer').ViewSpec, raw: view, calls }
}

describe('easing', () => {
	test('presets map to native curves', () => {
		expect(Easing.out(Easing.cubic)).toEqual({ kind: 'curve', curve: AnimationCurve.EaseOut })
		expect(Easing.out(Easing.quad)).toEqual({ kind: 'curve', curve: AnimationCurve.EaseOut })
		expect(Easing.in(Easing.ease)).toEqual({ kind: 'curve', curve: AnimationCurve.EaseIn })
		expect(Easing.inOut(Easing.ease)).toEqual({
			kind: 'curve',
			curve: AnimationCurve.EaseInOut,
		})
		expect(Easing.bounce.kind).toBe('spring')
	})

	test('springParams derives damping ratio and settle time', () => {
		const defaults = springParams()
		expect(defaults.dampingRatio).toBeCloseTo(1, 5)
		expect(defaults.duration).toBeCloseTo(0.55, 1)
		const custom = springParams({ mass: 1, damping: 10, stiffness: 100 })
		expect(custom.dampingRatio).toBeCloseTo(0.5, 5)
		expect(custom.duration).toBeGreaterThan(1.1)
		expect(custom.duration).toBeLessThan(1.4)
	})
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
	test('timing runs a native animation to the target', () => {
		const { view, raw, calls } = fakeView()
		const value = new AnimatedValue(0)
		value.bind(view, applyTranslateX)
		value.timing(-160, { duration: 140, easing: Easing.out(Easing.cubic) })
		expect(raw.translation.x).toBe(-160)
		expect(value.value).toBe(-160)
		expect(calls[0]).toEqual({
			kind: 'timing',
			seconds: 0.14,
			curveOrDamping: AnimationCurve.EaseOut,
		})
	})

	test('timing defaults to 300 ms ease in out', () => {
		const { view, calls } = fakeView()
		const value = new AnimatedValue(1)
		value.bind(view, applyOpacity)
		value.timing(0)
		expect(calls[0]).toEqual({
			kind: 'timing',
			seconds: 0.3,
			curveOrDamping: AnimationCurve.EaseInOut,
		})
	})

	test('spring uses the derived damping ratio', () => {
		const { view, calls } = fakeView()
		const value = new AnimatedValue(0)
		value.bind(view, applyOpacity)
		value.spring(1, { mass: 1, damping: 10, stiffness: 100 })
		expect(calls[0]?.kind).toBe('spring')
		expect(calls[0]?.curveOrDamping).toBeCloseTo(0.5, 5)
	})

	test('set applies immediately and cancels animations', () => {
		const { view, raw } = fakeView()
		const value = new AnimatedValue(0)
		value.bind(view, applyOpacity)
		value.set(0.5)
		expect(raw.opacity).toBe(0.5)
	})

	test('follow passes targets and settle times outside the native animation', () => {
		const { view, calls } = fakeView()
		const value = new AnimatedValue(0)
		const seen: [number, number][] = []
		value.follow(view, (_, to, settlesInMs) => seen.push([to, settlesInMs]))
		value.timing(120)
		value.timing(0, { duration: 160 })
		const springMs = value.spring(10)
		value.set(40)
		expect(seen).toEqual([
			[0, 0],
			[120, 300],
			[0, 160],
			[10, springMs],
			[40, 0],
		])
		expect(calls).toEqual([])
	})

	test('repeat alternates and stops when cancelled', async () => {
		const { view, calls } = fakeView()
		const value = new AnimatedValue(0)
		value.bind(view, applyOpacity)
		const stop = value.repeat(0, 1, { duration: 20 })
		await Bun.sleep(70)
		stop()
		const count = calls.length
		expect(count).toBeGreaterThanOrEqual(3)
		await Bun.sleep(50)
		expect(calls.length).toBe(count)
	})
})
