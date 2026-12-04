import { AnimatedValue, Easing, useAnimatedValue } from '../../components/Global/utils/Animated'
import { applyHapticFeedback } from '../../utils/haptics'
import type { EventHandler } from '../../types/Events'
import { useCompetingGestures } from './compose'
import { usePanGesture } from './pan'
import { useLongPressGesture, useTapGesture } from './press'
import type { QuickAction, SwipeAction } from './types'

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
 * Pan, long press and tap gestures for the shared {@link SwipeableRow}.
 *
 * Returns the pan recognizers for the row and the long press and tap recognizers for the
 * press overlay, which stops short of the trailing edge so row controls keep their own presses,
 * along with the foreground opacity driven by press feedback.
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
	const fgOpacity = useAnimatedValue(1.0)
	const setFgOpacity = (to: number) => fgOpacity.timing(to, { easing: Easing.bounce })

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

	const tapGesture = useTapGesture({
		onBegin: () => {
			setFgOpacity(PRESSED_OPACITY)
		},
		onDeactivate: (e) => {
			if (e.canceled) return
			if (isMenuOpen) return close()
			if (onPress) {
				applyHapticFeedback('info')
				onPress()
			}
		},
		onFinalize: () => {
			setFgOpacity(1.0)
		},
	})

	const longPressGesture = useLongPressGesture({
		onBegin: () => {
			setFgOpacity(PRESSED_OPACITY)
		},
		onActivate: () => {
			if (onLongPress) {
				applyHapticFeedback('info')
				onLongPress()
			}
			setFgOpacity(1.0)
		},
		onTouchesCancel: () => {
			setFgOpacity(1.0)
		},
	})

	const panGesture = usePanGesture({
		activeOffsetX: [-15, 15],
		failOffsetY: [-8, 8],
		onBegin: () => {
			if (disabled) return
			setFgOpacity(1.0)
		},
		onUpdate: (e) => {
			if (disabled) return
			tx.set(Math.max(Math.min(e.translationX, maxLeft), maxRight))
		},
		onDeactivate: (e) => {
			console.log(
				'[SR] pan.onDeactivate success=',
				!e.canceled,
				'tx=',
				tx.value,
				'isMenuOpen=',
				isMenuOpen,
			)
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

	useCompetingGestures(panGesture, longPressGesture, tapGesture)

	return {
		panRecognizers: panGesture.recognizers,
		pressRecognizers: [...longPressGesture.recognizers, ...tapGesture.recognizers],
		fgOpacity,
	}
}
