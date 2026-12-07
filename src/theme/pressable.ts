import { useInsertionEffect, useRef } from 'react'
import {
	GestureRecognizerState,
	LongPressGestureRecognizer,
	type Animator,
	type ViewProps,
} from 'nitro-ui-renderer'
import type { SpringPreset } from '../components/Global/utils/sheet'

export interface PressableOptions {
	onPress?: (() => void) | undefined
	onPressIn?: (() => void) | undefined
	onLongPress?: (() => void) | undefined
	disabled?: boolean | undefined
	scale?: number | undefined
	opacity?: number | undefined
	spring?: SpringPreset | undefined
}

const DEFAULT_SPRING: SpringPreset = { duration: 0.3, dampingRatio: 0.6 }
const LONG_PRESS_DELAY_MS = 500
let responder: LongPressGestureRecognizer | undefined

/**
 * Press recognizer: animates scale and/or opacity to the pressed value while a finger is down
 * and springs back on release or cancellation. A single zero-duration long press is used because
 * a tap recognizer beside it never fires on iOS. Like React Native's responder, the innermost
 * pressable with a handler takes the touch: Android also delivers it to every enclosing pressable.
 */
export function usePressable(options: PressableOptions): ViewProps['gestureRecognizers'] {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	const interactive =
		options.onPress != null ||
		options.onPressIn != null ||
		options.onLongPress != null ||
		options.scale != null ||
		options.opacity != null

	if (!interactive) return undefined

	const press = new LongPressGestureRecognizer()
	let longPressTimer: ReturnType<typeof setTimeout> | undefined
	let longPressed = false
	let animator: Animator | undefined
	press.minimumPressDuration = 0
	press.onLongPress = ({ state }, view) => {
		const {
			scale,
			opacity,
			disabled,
			onPress,
			onPressIn,
			spring = DEFAULT_SPRING,
		} = latest.current
		if (disabled) return
		const began = state === GestureRecognizerState.Began
		const ended = state === GestureRecognizerState.Ended
		const cancelled = state === GestureRecognizerState.Cancelled
		if (!began && !ended && !cancelled) return
		if (began) {
			if (onPress || latest.current.onLongPress) responder = press
			onPressIn?.()
			longPressed = false
			if (latest.current.onLongPress) {
				longPressTimer = setTimeout(() => {
					if (responder !== press) return
					longPressed = true
					latest.current.onLongPress?.()
				}, LONG_PRESS_DELAY_MS)
			}
		} else {
			clearTimeout(longPressTimer)
		}
		animator?.stopAnimation(true)
		animator = view.animateSpring(spring.duration, spring.dampingRatio, () => {
			if (scale != null) {
				const value = began ? scale : 1
				view.setScale(value, value, 1)
			}
			if (opacity != null) view.opacity = began ? opacity : 1
		})
		animator.startAnimation()
		if (began || responder !== press) return
		responder = undefined
		if (ended && !longPressed) onPress?.()
	}

	return [press]
}
