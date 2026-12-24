import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { isReducedMotionEnabled, setOnReducedMotionChange } from 'app-reducedmotion'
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

describe('reduced motion', () => {
	it('reads the OS setting and accepts a change listener', () => {
		expect(typeof isReducedMotionEnabled()).toBe('boolean')
		expect(() => setOnReducedMotionChange(() => {})).not.toThrow()
	})
})
