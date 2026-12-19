import { AnimatedValue, Easing } from '../../components/Global/utils/Animated'
import { applyHapticFeedback } from '../../utils/haptics'
import type { EventHandler } from '../../types/Events'
import { usePanGesture } from './pan'
import type { QuickAction, SwipeAction } from './types'
import type { PressableOptions } from '../../theme/pressable'

// Distance a row must be swiped before it opens quick actions or triggers its action
export const SWIPE_THRESHOLD = 80

// Fast flicks open quick actions even if the swipe distance is below the threshold
const SWIPE_VELOCITY_TRIGGER = 800

const PRESSED_OPACITY = 0.5

export const leftUnderlayOpacity = (tx: number, maxLeft: number) => {
	const leftMax = maxLeft === 0 ? 1 : maxLeft
	const denom = Math.max(1, Math.min(SWIPE_THRESHOLD, leftMax))
	const progress = Math.min(1, Math.max(0, tx / denom))
	return progress < 1 ? progress * 0.9 : 1
}

export const rightUnderlayOpacity = (tx: number, maxRight: number) => {
	const rightMax = maxRight === 0 ? -1 : maxRight
	const denom = Math.max(1, Math.min(SWIPE_THRESHOLD, Math.abs(rightMax)))
	const progress = Math.min(1, Math.max(0, -tx / denom))
	return progress < 1 ? progress * 0.9 : 1
}

type SwipeableRowGestureOptions = {
	tx: AnimatedValue
	maxLeft: number
	maxRight: number
	hasLeftSide: boolean
	hasRightSide: boolean
	isMenuOpen: boolean
	disabled?: boolean | undefined
	onPress?: EventHandler | undefined
	onLongPress?: EventHandler | undefined
	leftAction?: SwipeAction | null | undefined
	leftActions?: QuickAction[] | null | undefined
	rightAction?: SwipeAction | null | undefined
	rightActions?: QuickAction[] | null | undefined
	openMenu: () => void
	close: () => void
	syncClosedState: () => void
}

/**
 * Pan gesture and press options for the shared {@link SwipeableRow}.
 *
 * Returns the pan recognizers for the row and the `usePressable` options for its foreground,
 * where row controls keep their own presses as the innermost pressable.
 */
export const useSwipeableRowGesture = ({
	tx,
	maxLeft,
	maxRight,
	hasLeftSide,
	hasRightSide,
	isMenuOpen,
	disabled,
	onPress,
	onLongPress,
	leftAction,
	leftActions,
	rightAction,
	rightActions,
	openMenu,
	close,
	syncClosedState,
}: SwipeableRowGestureOptions) => {
	const snapOpen = (to: number) => {
		applyHapticFeedback('info')
		tx.timing(to, { duration: 140, easing: Easing.out(Easing.cubic) })
		openMenu()
	}

	const triggerAction = (action: SwipeAction) => {
		applyHapticFeedback('info')
		action.onTrigger()
		close()
	}

	const press: PressableOptions = {
		onPress: () => {
			if (isMenuOpen) return
			if (onPress) {
				applyHapticFeedback('info')
				onPress()
			}
		},
		onLongPress: () => {
			if (onLongPress) {
				applyHapticFeedback('info')
				onLongPress()
			}
		},
		opacity: PRESSED_OPACITY,
	}

	const panGesture = usePanGesture({
		activeOffsetX: [-15, 15],
		failOffsetY: [-8, 8],
		onUpdate: (e) => {
			if (disabled) return
			tx.set(Math.max(Math.min(e.translationX, maxLeft), maxRight))
		},
		onDeactivate: (e) => {
			if (disabled) return
			if (e.canceled) return
			const v = e.velocityX
			if (tx.value > SWIPE_THRESHOLD) {
				if (leftActions && leftActions.length > 0) return snapOpen(maxLeft)
				if (leftAction) return triggerAction(leftAction)
			}
			if (tx.value < -Math.min(SWIPE_THRESHOLD, Math.abs(maxRight) / 2)) {
				if (rightActions && rightActions.length > 0) return snapOpen(maxRight)
				if (rightAction) return triggerAction(rightAction)
			}
			if (v > SWIPE_VELOCITY_TRIGGER && hasLeftSide) {
				if (leftActions && leftActions.length > 0) return snapOpen(maxLeft)
				if (leftAction) return triggerAction(leftAction)
			}
			if (v < -SWIPE_VELOCITY_TRIGGER && hasRightSide) {
				if (rightActions && rightActions.length > 0) return snapOpen(maxRight)
				if (rightAction) return triggerAction(rightAction)
			}
			tx.timing(0, { duration: 160, easing: Easing.out(Easing.cubic) })
			syncClosedState()
		},
	})

	return { panRecognizers: panGesture.recognizers, press }
}
