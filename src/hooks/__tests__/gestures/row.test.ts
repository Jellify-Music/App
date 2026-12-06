import { describe, expect, mock, test } from 'bun:test'
import type { FinalizeEvent } from '../../gestures/types'

let tapOptions: { onDeactivate: (e: FinalizeEvent) => void } | undefined

mock.module('../../gestures/press', () => ({
	usePressGesture: (options: typeof tapOptions) => {
		tapOptions = options
		return { recognizers: [], node: {} }
	},
	useLongPressGesture: () => ({ recognizers: [], node: {} }),
}))
mock.module('../../gestures/pan', () => ({ usePanGesture: () => ({ recognizers: [], node: {} }) }))
mock.module('../../gestures/compose', () => ({ useCompetingGestures: () => ({}) }))
mock.module('../../../components/Global/utils/Animated', () => ({
	AnimatedValue: class {},
	Easing: { bounce: 0, out: () => 0, cubic: 0 },
	useAnimatedValue: () => ({ timing: () => {} }),
}))
mock.module('../../../utils/haptics', () => ({ applyHapticFeedback: () => {} }))

const { leftUnderlayOpacity, rightUnderlayOpacity, useSwipeableRowGesture } =
	await import('../../gestures/row')

const tapRow = (isMenuOpen: boolean) => {
	const onPress = mock()
	const close = mock()
	useSwipeableRowGesture({
		tx: {} as never,
		maxLeft: 0,
		maxRight: 0,
		hasLeftSide: false,
		hasRightSide: false,
		isMenuOpen,
		onPress,
		openMenu: () => {},
		close,
		syncClosedState: () => {},
	})
	tapOptions!.onDeactivate({ canceled: false } as FinalizeEvent)
	return { onPress, close }
}

describe('swipeable row underlay opacity', () => {
	test('left underlay fades in to 0.9 below the threshold and is opaque from it', () => {
		expect(leftUnderlayOpacity(0, 120)).toBe(0)
		expect(leftUnderlayOpacity(40, 120)).toBeCloseTo(0.45)
		expect(leftUnderlayOpacity(80, 120)).toBe(1)
		expect(leftUnderlayOpacity(120, 120)).toBe(1)
		expect(leftUnderlayOpacity(-30, 120)).toBe(0)
	})

	test('left menu progress uses its own width when below the threshold', () => {
		expect(leftUnderlayOpacity(24, 48)).toBeCloseTo(0.45)
		expect(leftUnderlayOpacity(48, 48)).toBe(1)
	})

	test('right underlay mirrors the left one', () => {
		expect(rightUnderlayOpacity(0, -120)).toBe(0)
		expect(rightUnderlayOpacity(-40, -120)).toBeCloseTo(0.45)
		expect(rightUnderlayOpacity(-80, -120)).toBe(1)
		expect(rightUnderlayOpacity(-40, -96)).toBeCloseTo(0.45)
		expect(rightUnderlayOpacity(30, -120)).toBe(0)
	})

	test('a side without actions never reveals', () => {
		expect(leftUnderlayOpacity(0, 0)).toBe(0)
		expect(rightUnderlayOpacity(0, 0)).toBe(0)
	})

	test('tapping a closed row presses it', () => {
		const { onPress, close } = tapRow(false)
		expect(onPress).toHaveBeenCalledTimes(1)
		expect(close).not.toHaveBeenCalled()
	})

	test('tapping an open row skips onPress and leaves closing to the overlay', () => {
		const { onPress, close } = tapRow(true)
		expect(onPress).not.toHaveBeenCalled()
		expect(close).not.toHaveBeenCalled()
	})
})
