import { afterEach, beforeEach, describe, expect, jest, test } from 'bun:test'
import { AnimatedValue } from '../../../../Global/utils/Animated/animated-value'
import {
	TICKER_DEFAULTS,
	TickerController,
	type TickerOptions,
	type TickerState,
} from '../../../../Global/utils/Animated/ticker-controller'

const options = (overrides: Partial<TickerOptions> = {}): TickerOptions => ({
	...TICKER_DEFAULTS,
	marqueeDelay: 1500,
	duration: 10000,
	...overrides,
})

function setup(widths: { containerWidth: number; textWidth: number }, overrides = {}) {
	const value = new AnimatedValue(0)
	const targets: number[] = []
	const timing = value.timing.bind(value)
	value.timing = (to, config) => {
		targets.push(to)
		return timing(to, config)
	}
	const states: TickerState[] = []
	const controller = new TickerController(
		value,
		{ measure: () => widths, onState: (state) => states.push(state) },
		options(overrides),
	)
	return { value, targets, states, controller }
}

async function advance(ms: number) {
	for (let elapsed = 0; elapsed < ms; elapsed++) {
		jest.advanceTimersByTime(1)
		await Promise.resolve()
		await Promise.resolve()
	}
}

describe('TickerController', () => {
	beforeEach(() => jest.useFakeTimers())
	afterEach(() => jest.useRealTimers())

	test('stays static when the text fits', async () => {
		const { controller, targets } = setup({ containerWidth: 300, textWidth: 200 })
		controller.mount()
		await advance(20000)
		expect(controller.state.contentFits).toBe(true)
		expect(targets).toEqual([])
		controller.dispose()
	})

	test('tolerates one point of overflow', async () => {
		const { controller, targets } = setup({ containerWidth: 300, textWidth: 301 })
		controller.mount()
		await advance(5000)
		expect(targets).toEqual([])
		controller.dispose()
	})

	test('scrolls by text width plus spacer after the marquee delay and loops', async () => {
		const { controller, targets, value } = setup({ containerWidth: 100, textWidth: 400 })
		controller.mount()
		await advance(1699)
		expect(targets).toEqual([])
		await advance(2)
		expect(targets).toEqual([-450])
		await advance(10000)
		expect(value.value).toBe(0)
		await advance(1500)
		expect(targets).toEqual([-450, -450])
		controller.dispose()
	})

	test('bounces to the end and back when the overflow is short', async () => {
		const { controller, targets } = setup({ containerWidth: 300, textWidth: 320 })
		controller.mount()
		await advance(1800)
		expect(controller.state.shouldBounce).toBe(true)
		expect(targets).toEqual([-30])
		await advance(10000)
		expect(targets).toEqual([-30, 10])
		await advance(10002)
		expect(targets).toEqual([-30, 10, -30])
		controller.dispose()
	})

	test('does not loop when loop is false', async () => {
		const { controller, targets } = setup(
			{ containerWidth: 100, textWidth: 400 },
			{ loop: false },
		)
		controller.mount()
		await advance(60000)
		expect(targets).toEqual([-450])
		controller.dispose()
	})

	test('uses scrollSpeed when no duration is given', async () => {
		const { controller, targets } = setup(
			{ containerWidth: 100, textWidth: 400 },
			{ duration: undefined, scrollSpeed: 1, loop: false },
		)
		controller.mount()
		await advance(1800)
		expect(targets).toEqual([-450])
		controller.dispose()
	})

	test('resets and restarts when the children change', async () => {
		const { controller, targets, value } = setup({ containerWidth: 100, textWidth: 400 })
		controller.mount()
		await advance(5000)
		expect(value.value).toBe(-450)
		controller.childrenChanged()
		expect(value.value).toBe(0)
		expect(controller.state.isScrolling).toBe(true)
		await advance(1500)
		expect(controller.state.isScrolling).toBe(false)
		await advance(1800)
		expect(targets).toEqual([-450, -450])
		controller.dispose()
	})

	test('dispose stops the animation and timers', async () => {
		const { controller, targets, value } = setup({ containerWidth: 100, textWidth: 400 })
		controller.mount()
		await advance(5000)
		controller.dispose()
		expect(value.value).toBe(0)
		await advance(60000)
		expect(targets).toEqual([-450])
	})

	test('dragging clamps the offset to the overflow', () => {
		const { controller, value } = setup({ containerWidth: 100, textWidth: 400 })
		controller.distance = 300
		controller.scrollTo(-120)
		expect(value.value).toBe(-120)
		controller.scrollTo(-999)
		expect(value.value).toBe(-300)
		controller.scrollTo(40)
		expect(value.value).toBe(0)
	})

	test('disabled prevents the animation', async () => {
		const { controller, targets } = setup(
			{ containerWidth: 100, textWidth: 400 },
			{ disabled: true },
		)
		controller.mount()
		await advance(20000)
		expect(targets).toEqual([])
		controller.dispose()
	})
})
