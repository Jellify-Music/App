import { useEffect, useInsertionEffect, useRef } from 'react'
import { GestureRecognizerState, PanGestureRecognizer, type ViewSpec } from 'nitro-ui-renderer'
import { GestureLeaf, runAll } from './arbiter'
import type { FinalizeEvent, Gesture, GestureEvent } from './types'
import { guarded } from '../../utils/logging/globalErrorHandler'

type Range = [number, number]

export type PanOptions = {
	enabled?: boolean
	activeOffsetX?: Range
	activeOffsetY?: Range
	failOffsetX?: Range
	failOffsetY?: Range
	shouldBegin?: (e: GestureEvent) => boolean
	onBegin?: (e: GestureEvent) => void
	onActivate?: (e: GestureEvent) => void
	onUpdate?: (e: GestureEvent) => void
	onDeactivate?: (e: FinalizeEvent) => void
	onFinalize?: (e: FinalizeEvent) => void
}

export type PanPhase = 'began' | 'changed' | 'ended' | 'cancelled'

const outside = (value: number, range?: Range) =>
	range !== undefined && (value < range[0] || value > range[1])

export const createPanMachine = (getOptions: () => PanOptions) => {
	let begun = false
	let activated = false
	let dead = false
	let last: GestureEvent = {
		translationX: 0,
		translationY: 0,
		velocityX: 0,
		velocityY: 0,
		x: 0,
		y: 0,
	}

	const finish = (canceled: boolean) => {
		if (!begun) return
		const options = getOptions()
		const wasActivated = activated
		const failed = dead
		begun = false
		activated = false
		dead = false
		leaf.release()
		runAll(
			() => {
				if (wasActivated) options.onDeactivate?.({ ...last, canceled })
			},
			() => options.onFinalize?.({ ...last, canceled: canceled || failed }),
		)
	}

	const leaf = new GestureLeaf(() => finish(true))

	const evaluate = () => {
		const options = getOptions()
		if (activated) {
			options.onUpdate?.(last)
			return
		}
		if (
			outside(last.translationX, options.failOffsetX) ||
			outside(last.translationY, options.failOffsetY)
		) {
			dead = true
			return
		}
		const hasActive = options.activeOffsetX !== undefined || options.activeOffsetY !== undefined
		const reached =
			!hasActive ||
			outside(last.translationX, options.activeOffsetX) ||
			outside(last.translationY, options.activeOffsetY)
		if (!reached) return
		if (!leaf.tryActivate()) {
			dead = true
			return
		}
		activated = true
		options.onActivate?.(last)
		options.onUpdate?.(last)
	}

	return {
		leaf,
		shouldBegin(e: GestureEvent) {
			const options = getOptions()
			if (options.enabled === false || options.shouldBegin?.(e) === false) return false
			if (
				outside(e.translationX, options.failOffsetX) ||
				outside(e.translationY, options.failOffsetY)
			)
				return false
			const horizontal = options.activeOffsetX !== undefined
			const vertical = options.activeOffsetY !== undefined
			if (horizontal && !vertical) return Math.abs(e.translationX) >= Math.abs(e.translationY)
			if (vertical && !horizontal) return Math.abs(e.translationY) >= Math.abs(e.translationX)
			return true
		},
		handle(phase: PanPhase, e: GestureEvent) {
			last = e
			if (phase === 'began') {
				runAll(
					() => begun && finish(true),
					() => {
						begun = true
						activated = false
						dead = false
						getOptions().onBegin?.(e)
					},
					evaluate,
				)
				return
			}
			if (!begun) return
			if (phase === 'changed') {
				if (!dead) evaluate()
				return
			}
			finish(phase === 'cancelled')
		},
	}
}

const usePanRecognizer = (getOptions: () => PanOptions): Gesture => {
	const machine = createPanMachine(getOptions)
	const recognizer = guarded(new PanGestureRecognizer())
	const read = (view: ViewSpec): GestureEvent => {
		const translation = recognizer.translation(view)
		const velocity = recognizer.velocity(view)
		const location = recognizer.location(view)
		return {
			translationX: translation.x,
			translationY: translation.y,
			velocityX: velocity.x,
			velocityY: velocity.y,
			x: location.x,
			y: location.y,
			view,
		}
	}
	recognizer.gestureRecognizerShouldBegin = (_, view) => machine.shouldBegin(read(view))
	recognizer.onPan = (_, view) => {
		const e = read(view)
		switch (recognizer.state) {
			case GestureRecognizerState.Began:
				return machine.handle('began', e)
			case GestureRecognizerState.Changed:
				return machine.handle('changed', e)
			case GestureRecognizerState.Ended:
				return machine.handle('ended', e)
			case GestureRecognizerState.Cancelled:
				return machine.handle('cancelled', e)
		}
	}
	machine.leaf.isLive = () =>
		recognizer.state === GestureRecognizerState.Began ||
		recognizer.state === GestureRecognizerState.Changed
	const gesture = { recognizers: [recognizer], node: machine.leaf }

	useEffect(() => () => gesture.recognizers[0]?.dispose(), [gesture])

	return gesture
}

/** Pan with RNGH activation and fail offsets, enforced in JS over a dominant-axis native begin. */
export const usePanGesture = (options: PanOptions): Gesture => {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	return usePanRecognizer(() => latest.current)
}
