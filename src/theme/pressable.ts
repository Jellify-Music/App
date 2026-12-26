import { useContext, useEffect, useInsertionEffect, useRef } from 'react'
import {
	GestureRecognizerState,
	LongPressGestureRecognizer,
	TapGestureRecognizer,
	type Animator,
	type ViewProps,
	type ViewSpec,
} from 'nitro-ui-renderer'
import type { SpringPreset } from '../components/Global/utils/sheet'
import {
	KeyboardTapsContext,
	dismissKeyboard,
	isOnTextInput,
	isTextInput,
	useDismissibleTextInput,
	useKeyboardShouldPersistTaps,
	useScrollViewRelease,
	type KeyboardShouldPersistTaps,
} from './keyboard-taps'
import { guarded } from '../utils/logging/globalErrorHandler'

export interface PressableOptions {
	onPress?: (() => void) | undefined
	onPressIn?: (() => void) | undefined
	onLongPress?: (() => void) | undefined
	disabled?: boolean | undefined
	/** Keeps the touch from the pressables around it, in whichever order they hear of it. */
	exclusive?: boolean | undefined
	scale?: number | undefined
	opacity?: number | undefined
	spring?: SpringPreset | undefined
}

interface TouchedPressable {
	press: LongPressGestureRecognizer
	claims: boolean
	exclusive: boolean
	unpress: () => void
	pressIn: () => void
}

const DEFAULT_SPRING: SpringPreset = { duration: 0.3, dampingRatio: 0.6 }
const LONG_PRESS_DELAY_MS = 500
let responder: LongPressGestureRecognizer | undefined
let touched: TouchedPressable[] = []
let settleTimer: ReturnType<typeof setTimeout> | undefined

function settleTouch() {
	clearTimeout(settleTimer)
	const settling = touched
	touched = []
	for (const { pressIn } of settling) pressIn()
}

function touch(pressable: TouchedPressable) {
	// Android reports a touch to the inner view first, which would leave the outer one responding
	if (!pressable.exclusive && touched.some(({ exclusive }) => exclusive)) {
		pressable.unpress()
		return
	}
	if (pressable.claims) {
		responder = pressable.press
		for (const { unpress } of touched) unpress()
		touched = []
	}
	touched.push(pressable)
	clearTimeout(settleTimer)
	settleTimer = setTimeout(settleTouch, 0)
}

function release(press: LongPressGestureRecognizer) {
	if (touched.some((pressable) => pressable.press === press)) settleTouch()
	if (responder !== press) return false
	responder = undefined
	return true
}

/** Press recognizer where, like React Native's responder, the innermost pressable with a handler takes the touch. */
export function usePressable(options: PressableOptions): ViewProps['gestureRecognizers'] {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	const keyboardTaps = useContext(KeyboardTapsContext)
	const dismissibleTextInput = useDismissibleTextInput()
	const releaseScrollView = useScrollViewRelease()
	const interactive =
		options.onPress != null ||
		options.onPressIn != null ||
		options.onLongPress != null ||
		options.scale != null ||
		options.opacity != null

	if (!interactive) return undefined

	const press = guarded(new LongPressGestureRecognizer())
	let longPressTimer: ReturnType<typeof setTimeout> | undefined
	let longPressed = false
	let pressed = false
	let capturedByScrollView = false
	let animator: Animator | undefined
	press.minimumPressDuration = 0

	const apply = (view: ViewSpec, down: boolean) => {
		const { scale, opacity } = latest.current
		if (scale != null) {
			const value = down ? scale : 1
			view.setScale(value, value, 1)
		}
		if (opacity != null) view.opacity = down ? opacity : 1
	}

	// Whether the view is drawn pressed, so touch and recognizer events don't restart the spring
	let shown = false
	// Set once the recognizer reports touches: its Began can then arrive after the finger has lifted
	let touchDriven = false
	let touchDown = false

	const animate = (view: ViewSpec, down: boolean) => {
		if (down === shown) return
		shown = down
		const { spring = DEFAULT_SPRING } = latest.current
		animator?.stopAnimation(true)
		animator = view.animateSpring(spring.duration, spring.dampingRatio, () => apply(view, down))
		animator.startAnimation()
	}

	const scrollViewHasTouch = (numberOfTouches: number) =>
		keyboardTaps === 'never' && numberOfTouches > 0 && dismissibleTextInput() !== undefined

	// Press feedback from the touch itself. Inside a native context menu UIKit holds the recognizer's
	// events back until the menu's long press fails, which for a tap is the release.
	press.onTouch = ({ numberOfTouches }, view, down) => {
		touchDriven = true
		touchDown = down
		if (down && (latest.current.disabled || scrollViewHasTouch(numberOfTouches))) return
		animate(view, down)
	}

	press.onLongPress = ({ state, numberOfTouches }, view) => {
		if (state === GestureRecognizerState.Began)
			capturedByScrollView = scrollViewHasTouch(numberOfTouches)
		if (capturedByScrollView) {
			if (state === GestureRecognizerState.Ended) releaseScrollView()
			if (
				state === GestureRecognizerState.Ended ||
				state === GestureRecognizerState.Cancelled
			)
				capturedByScrollView = false
			return
		}
		const { disabled, onPress, onLongPress } = latest.current
		if (disabled) return
		if (state === GestureRecognizerState.Began) {
			pressed = true
			longPressed = false
			if (onLongPress) {
				longPressTimer = setTimeout(() => {
					if (responder !== press) return
					longPressed = true
					latest.current.onLongPress?.()
				}, LONG_PRESS_DELAY_MS)
			}
			if (!touchDriven || touchDown) animate(view, true)
			touch({
				press,
				claims: onPress != null || onLongPress != null,
				exclusive: latest.current.exclusive === true,
				unpress: () => {
					pressed = false
					clearTimeout(longPressTimer)
					animator?.stopAnimation(true)
					shown = false
					apply(view, false)
				},
				pressIn: () => latest.current.onPressIn?.(),
			})
			return
		}
		const ended = state === GestureRecognizerState.Ended
		if (!ended && state !== GestureRecognizerState.Cancelled) return
		const responded = release(press)
		clearTimeout(longPressTimer)
		animate(view, false)
		pressed = false
		if (responded && ended && !longPressed) onPress?.()
	}

	return [press]
}

/** A scroll view's share of the responder: with the keyboard up, a tap no pressable handles and that misses every input blurs it. */
export function useScrollViewKeyboardTaps(own?: KeyboardShouldPersistTaps) {
	const keyboardShouldPersistTaps = useKeyboardShouldPersistTaps(own)
	const dismissibleTextInput = useDismissibleTextInput()

	const tap = guarded(new TapGestureRecognizer())
	tap.gestureRecognizerShouldBegin = (recognizer) => {
		if (keyboardShouldPersistTaps === 'always' || responder !== undefined) return false
		const input = dismissibleTextInput()
		if (input === undefined) return false
		return !isTextInput(input) || !isOnTextInput(input, recognizer.location(input))
	}
	tap.onTap = () => {
		const input = dismissibleTextInput()
		if (input) dismissKeyboard(input)
	}

	useEffect(() => () => tap.dispose(), [tap])

	return { keyboardShouldPersistTaps, gestureRecognizers: [tap] }
}
