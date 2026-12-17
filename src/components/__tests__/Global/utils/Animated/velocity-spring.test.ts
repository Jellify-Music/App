import { describe, expect, test } from 'bun:test'
import { VelocitySpring } from '../../../../Global/utils/Animated/velocity-spring'

const FRAME_MS = 1000 / 120

function fakeFrames() {
	let time = 0
	let pending: (() => void) | undefined
	return {
		scheduler: {
			request: (callback: () => void) => {
				pending = callback
				return 1
			},
			cancel: () => {
				pending = undefined
			},
			now: () => time,
		},
		/** Runs `count` frames, or fewer if the spring comes to rest. */
		run(count: number) {
			for (let i = 0; i < count && pending; i++) {
				time += FRAME_MS
				const callback = pending
				pending = undefined
				callback()
			}
		},
		get running() {
			return pending !== undefined
		},
	}
}

const config = { mass: 4, damping: 120, stiffness: 1050 }

describe('VelocitySpring', () => {
	test('settles on its target and stops requesting frames', () => {
		const frames = fakeFrames()
		const applied: number[] = []
		const spring = new VelocitySpring(0, (v) => applied.push(v), config, frames.scheduler)
		spring.springTo(100)
		frames.run(240)
		expect(frames.running).toBe(false)
		expect(spring.value).toBe(100)
		expect(applied.at(-1)).toBe(100)
	})

	test('keeps its velocity when retargeted every frame', () => {
		const frames = fakeFrames()
		const carried = new VelocitySpring(0, () => {}, config, frames.scheduler)
		for (let frame = 1; frame <= 30; frame++) {
			carried.springTo(frame * 4)
			frames.run(1)
		}

		const restarted: number[] = []
		let position = 0
		for (let frame = 1; frame <= 30; frame++) {
			const fresh = fakeFrames()
			const spring = new VelocitySpring(position, () => {}, config, fresh.scheduler)
			spring.springTo(frame * 4)
			fresh.run(1)
			position = spring.value
			restarted.push(position)
		}

		const finger = 30 * 4
		expect(finger - carried.value).toBeLessThan(finger - restarted.at(-1)!)
		expect(finger - carried.value).toBeLessThan(60)
	})

	test('set jumps without animating', () => {
		const frames = fakeFrames()
		const applied: number[] = []
		const spring = new VelocitySpring(0, (v) => applied.push(v), config, frames.scheduler)
		spring.springTo(50)
		frames.run(2)
		spring.set(10)
		expect(frames.running).toBe(false)
		expect(spring.value).toBe(10)
		expect(applied.at(-1)).toBe(10)
	})
})
