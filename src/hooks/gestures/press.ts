import { useEffect, useInsertionEffect, useRef } from 'react'
import {
	GestureRecognizerState,
	LongPressGestureRecognizer,
	TapGestureRecognizer,
	type Point,
	type ViewSpec,
} from 'nitro-ui-renderer'
import { useScrollViewRelease } from '../../theme/keyboard-taps'
import { GestureLeaf, runAll } from './arbiter'
import {
	EXCLUSIVE_TAP_DELAY_MS,
	type FinalizeEvent,
	type Gesture,
	type GestureEvent,
} from './types'
import { guarded } from '../../utils/logging/globalErrorHandler'

export type TapOptions = {
	enabled?: boolean
	numberOfTaps?: number
	onBegin?: (e: GestureEvent) => void
	onActivate?: (e: GestureEvent) => void
	onDeactivate?: (e: FinalizeEvent) => void
	onFinalize?: (e: FinalizeEvent) => void
}

export type PressOptions = Omit<TapOptions, 'numberOfTaps'>

export type LongPressOptions = {
	enabled?: boolean
	/** Called when the press duration is reached with the touch location; returning false fails the press. */
	shouldBegin?: (e: GestureEvent) => boolean
	minDuration?: number
	maxDistance?: number
	onBegin?: (e: GestureEvent) => void
	onActivate?: (e: GestureEvent) => void
	onUpdate?: (e: GestureEvent) => void
	onDeactivate?: (e: FinalizeEvent) => void
	onTouchesCancel?: (e: GestureEvent) => void
	onFinalize?: (e: FinalizeEvent) => void
}

export type PressPhase = 'began' | 'changed' | 'ended' | 'cancelled'

const ZERO = { translationX: 0, translationY: 0, velocityX: 0, velocityY: 0, x: 0, y: 0 }

export const DEFAULT_LONG_PRESS_MIN_DURATION = 500

/** `onRelease` runs after a tap activates, which a native tap does without taking the touch from the scroll view. */
export const createTapMachine = (
	getOptions: () => TapOptions,
	numberOfTaps = 1,
	onRelease?: () => void,
) => {
	let begun = false
	let view: ViewSpec | undefined
	let point: Point = { x: 0, y: 0 }
	const ev = (): GestureEvent => ({ ...ZERO, ...point, view })
	let timer: ReturnType<typeof setTimeout> | undefined

	const clearTimer = () => {
		if (timer !== undefined) clearTimeout(timer)
		timer = undefined
	}

	const finalize = (canceled: boolean) => {
		clearTimer()
		if (!begun) return
		begun = false
		leaf.release()
		getOptions().onFinalize?.({ ...ev(), canceled })
	}

	const succeed = () => {
		timer = undefined
		if (!leaf.tryActivate()) return finalize(true)
		const options = getOptions()
		runAll(
			() => options.onActivate?.(ev()),
			() => options.onDeactivate?.({ ...ev(), canceled: false }),
			() => finalize(false),
			() => onRelease?.(),
		)
	}

	const leaf = new GestureLeaf(() => finalize(true), {
		tap: true,
		multiTap: numberOfTaps > 1,
	})

	return {
		leaf,
		shouldBegin: () => getOptions().enabled !== false,
		handle(phase: PressPhase, target?: ViewSpec, location?: Point) {
			view = target ?? view
			point = location ?? point
			if (phase === 'began') {
				runAll(
					() => begun && finalize(true),
					() => {
						begun = true
						getOptions().onBegin?.(ev())
					},
				)
				return
			}
			if (!begun || phase === 'changed') return
			if (phase === 'cancelled') return finalize(true)
			if (leaf.waitsForHigherPriorityTap()) {
				timer = setTimeout(succeed, EXCLUSIVE_TAP_DELAY_MS)
				return
			}
			succeed()
		},
	}
}

export const createLongPressMachine = (getOptions: () => LongPressOptions) => {
	let begun = false
	let activated = false
	let view: ViewSpec | undefined
	let point: Point = { x: 0, y: 0 }
	const ev = (): GestureEvent => ({ ...ZERO, ...point, view })

	const finalize = (canceled: boolean) => {
		if (!begun) return
		const options = getOptions()
		const wasActivated = activated
		begun = false
		activated = false
		leaf.release()
		runAll(
			() => {
				if (wasActivated && !canceled) options.onDeactivate?.({ ...ev(), canceled: false })
			},
			() => {
				if (canceled) options.onTouchesCancel?.(ev())
			},
			() => options.onFinalize?.({ ...ev(), canceled }),
		)
	}

	const leaf = new GestureLeaf(() => finalize(true))

	return {
		leaf,
		shouldBegin: (e?: GestureEvent) => {
			const options = getOptions()
			return (
				options.enabled !== false && (e === undefined || options.shouldBegin?.(e) !== false)
			)
		},
		handle(phase: PressPhase, target?: ViewSpec, location?: Point) {
			view = target ?? view
			point = location ?? point
			if (phase === 'began') {
				const options = getOptions()
				runAll(
					() => begun && finalize(true),
					() => {
						begun = true
						activated = false
					},
					() => options.onBegin?.(ev()),
					() => {
						if (!leaf.tryActivate()) return finalize(true)
						activated = true
						options.onActivate?.(ev())
					},
				)
				return
			}
			if (!begun) return
			if (phase === 'changed') {
				if (activated) getOptions().onUpdate?.(ev())
				return
			}
			finalize(phase === 'cancelled')
		},
	}
}

const isTracking = (state: GestureRecognizerState) =>
	state === GestureRecognizerState.Began || state === GestureRecognizerState.Changed

const phaseOf = (state: GestureRecognizerState): PressPhase | undefined => {
	if (state === GestureRecognizerState.Began) return 'began'
	if (state === GestureRecognizerState.Changed) return 'changed'
	if (state === GestureRecognizerState.Ended) return 'ended'
	if (state === GestureRecognizerState.Cancelled) return 'cancelled'
	return undefined
}

const useTapRecognizer = (getOptions: () => TapOptions, numberOfTaps: number): Gesture => {
	const releaseScrollView = useScrollViewRelease()
	const machine = createTapMachine(getOptions, numberOfTaps, releaseScrollView)
	const recognizer = guarded(new TapGestureRecognizer())
	recognizer.numberOfTapsRequired = numberOfTaps
	recognizer.gestureRecognizerShouldBegin = () => machine.shouldBegin()
	recognizer.onTap = (_, view) => {
		const location = recognizer.location(view)
		machine.handle('began', view, location)
		machine.handle('ended', view, location)
	}
	const gesture = { recognizers: [recognizer], node: machine.leaf }

	useEffect(() => () => gesture.recognizers[0]?.dispose(), [gesture])

	return gesture
}

/** Native tap: every callback fires on release; slop and duration are the native limits. */
export const useTapGesture = (options: TapOptions): Gesture => {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	return useTapRecognizer(() => latest.current, options.numberOfTaps ?? 1)
}

const useLongPressRecognizer = (
	getOptions: () => LongPressOptions,
	minDuration: number,
	maxDistance: number | undefined,
): Gesture => {
	const machine = createLongPressMachine(getOptions)
	const recognizer = guarded(new LongPressGestureRecognizer())
	recognizer.minimumPressDuration = minDuration / 1000
	if (maxDistance !== undefined) recognizer.allowableMovement = maxDistance
	recognizer.gestureRecognizerShouldBegin = (_, view) =>
		machine.shouldBegin({ ...ZERO, ...recognizer.location(view), view })
	recognizer.onLongPress = (r, view) => {
		const phase = phaseOf(r.state)
		if (phase) machine.handle(phase, view, recognizer.location(view))
	}
	machine.leaf.isLive = () => isTracking(recognizer.state)
	const gesture = { recognizers: [recognizer], node: machine.leaf }

	useEffect(() => () => gesture.recognizers[0]?.dispose(), [gesture])

	return gesture
}

export const useLongPressGesture = (options: LongPressOptions): Gesture => {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	return useLongPressRecognizer(
		() => latest.current,
		options.minDuration ?? DEFAULT_LONG_PRESS_MIN_DURATION,
		options.maxDistance,
	)
}

const useTouchDownPressRecognizer = (getOptions: () => PressOptions): Gesture => {
	const releaseScrollView = useScrollViewRelease()
	const machine = createTapMachine(getOptions, 1, releaseScrollView)
	const recognizer = guarded(new LongPressGestureRecognizer())
	recognizer.minimumPressDuration = 0
	recognizer.gestureRecognizerShouldBegin = () => machine.shouldBegin()
	recognizer.onLongPress = (r, view) => {
		const phase = phaseOf(r.state)
		if (phase) machine.handle(phase, view, recognizer.location(view))
	}
	const gesture = { recognizers: [recognizer], node: machine.leaf }

	useEffect(() => () => gesture.recognizers[0]?.dispose(), [gesture])

	return gesture
}

const useTouchDownPressGesture = (options: PressOptions): Gesture => {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	return useTouchDownPressRecognizer(() => latest.current)
}

/** Tap that begins on touch down and activates on release unless a competing gesture won. */
export const usePressGesture: (options: PressOptions) => Gesture = useTouchDownPressGesture
