import { useMemo, useRef } from 'react'
import {
	GestureRecognizerState,
	LongPressGestureRecognizer,
	type ViewProps,
} from 'nitro-ui-renderer'

export interface PressableOptions {
	onPress?: (() => void) | undefined
	onPressIn?: (() => void) | undefined
	disabled?: boolean | undefined
	scale?: number | undefined
	opacity?: number | undefined
}

const SPRING_DURATION = 0.3
const SPRING_DAMPING = 0.6

/**
 * Press recognizer: animates scale and/or opacity to the pressed value while a finger is down
 * and springs back on release or cancellation. A single zero-duration long press is used because
 * a tap recognizer beside it never fires on iOS.
 */
export function usePressable(options: PressableOptions): ViewProps['gestureRecognizers'] {
	const latest = useRef(options)
	latest.current = options
	const interactive =
		options.onPress != null ||
		options.onPressIn != null ||
		options.scale != null ||
		options.opacity != null

	return useMemo(() => {
		if (!interactive) return undefined

		const press = new LongPressGestureRecognizer()
		press.minimumPressDuration = 0
		press.onLongPress = ({ state }, view) => {
			const { scale, opacity, disabled, onPress, onPressIn } = latest.current
			if (disabled) return
			const began = state === GestureRecognizerState.Began
			const ended = state === GestureRecognizerState.Ended
			const cancelled = state === GestureRecognizerState.Cancelled
			if (!began && !ended && !cancelled) return
			if (began) onPressIn?.()
			view.animateSpring(SPRING_DURATION, SPRING_DAMPING, () => {
				if (scale != null) {
					const value = began ? scale : 1
					view.setScale(value, value, 1)
				}
				if (opacity != null) view.opacity = began ? opacity : 1
			}).startAnimation()
			if (ended) onPress?.()
		}

		return [press]
	}, [interactive])
}
