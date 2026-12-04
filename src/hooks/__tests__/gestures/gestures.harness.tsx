import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { isReducedMotionEnabled, setOnReducedMotionChange } from 'app-reducedmotion'
import {
	AnimatedValue,
	Easing,
	applyOpacity,
	applyTranslateX,
	bounceIn,
	fadeIn,
	fadeOut,
} from '../../../components/Global/utils/Animated'
import {
	useCompetingGestures,
	useDragReorder,
	useExclusiveGestures,
	useLongPressGesture,
	usePanGesture,
	useSimultaneousGestures,
	useTapGesture,
} from '../../gestures'

const refs: { current: ViewRef | null }[] = []

function Row({ slot }: { slot: number }) {
	const pan = usePanGesture({
		activeOffsetX: [-15, 15],
		failOffsetY: [-8, 8],
		onUpdate: () => {},
	})
	const tap = useTapGesture({})
	const doubleTap = useTapGesture({ numberOfTaps: 2 })
	const press = useLongPressGesture({})
	const row = useCompetingGestures(pan, press, tap)
	const exclusive = useExclusiveGestures(row, doubleTap)
	const reorder = useDragReorder({
		index: 0,
		count: 3,
		itemHeight: 60,
		onReorder: () => {},
	})
	const all = useSimultaneousGestures(exclusive, reorder)
	return (
		<View
			layout={{ width: 200, height: 60 }}
			gestureRecognizers={all.recognizers}
			ref={(view) => {
				refs[slot] = { current: view }
			}}
		/>
	)
}

describe('gesture recognizers', () => {
	it('attaches composed recognizers to a native view', async () => {
		await render(<Row slot={0} />)
		await waitFor(() => expect(refs[0]?.current).toBeTruthy())
	})
})

describe('animated values', () => {
	it('drives native view properties with timing and spring', async () => {
		await render(<Row slot={1} />)
		await waitFor(() => expect(refs[1]?.current).toBeTruthy())
		const view = refs[1]!.current!
		const x = new AnimatedValue(0)
		x.bind(view, applyTranslateX)
		x.timing(-160, { duration: 140, easing: Easing.out(Easing.cubic) })
		await waitFor(() => expect(Math.round(view.translation.x)).toBe(-160))
		x.spring(0)
		await waitFor(() => expect(Math.round(view.translation.x)).toBe(0))
		const opacity = new AnimatedValue(1)
		opacity.bind(view, applyOpacity)
		const stop = opacity.repeat(1, 0.5, { duration: 50 })
		stop()
		opacity.set(1)
		expect(view.opacity).toBe(1)
	})

	it('runs the layout presets', async () => {
		await render(<Row slot={2} />)
		await waitFor(() => expect(refs[2]?.current).toBeTruthy())
		const view = refs[2]!.current!
		fadeIn(view, 0.1)
		await waitFor(() => expect(view.opacity).toBe(1))
		fadeOut(view, 0.1)
		await waitFor(() => expect(view.opacity).toBe(0))
		bounceIn(view, 0.2)
	})
})

describe('reduced motion', () => {
	it('reads the OS setting and accepts a change listener', () => {
		expect(typeof isReducedMotionEnabled()).toBe('boolean')
		expect(() => setOnReducedMotionChange(() => {})).not.toThrow()
	})
})
