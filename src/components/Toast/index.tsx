import { useEffect, useInsertionEffect, useRef, useState } from 'react'
import {
	AnimationCurve,
	GestureRecognizerState,
	PanGestureRecognizer,
	View,
	type ViewRef,
} from 'nitro-ui-renderer'
import { setToastHandlers } from './toast-ref'
import Toast from './toast-ref'
import type { ToastConfig, ToastShowParams } from './types'
import { guarded } from '../../utils/logging/globalErrorHandler'

export { Toast }
export type { ToastConfig, ToastProps, ToastShowParams, ToastType } from './types'

const DEFAULT_VISIBILITY_TIME = 4000
const DEFAULT_TOP_OFFSET = 40
const TOAST_WIDTH = 340
const TOAST_HEIGHT = 60
const SHADOW_ALLOWANCE = 10
const ANIMATION_SECONDS = 0.25
const SWIPE_DISMISS_DISTANCE = 10

interface ToastHostProps {
	config: ToastConfig
	topOffset?: number
}

export function ToastHost({ config, topOffset = DEFAULT_TOP_OFFSET }: ToastHostProps) {
	const [toast, setToast] = useState<ToastShowParams | null>(null)
	const view = useRef<ViewRef | null>(null)
	const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const unmountTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	const presented = useRef(false)
	const enterPending = useRef(false)
	const hiddenOffset = -(topOffset + TOAST_HEIGHT + SHADOW_ALLOWANCE)

	const moveTo = useRef((_y: number) => {})
	const hide = useRef(() => {})
	useInsertionEffect(() => {
		moveTo.current = (y: number) => {
			const node = view.current
			if (!node) return
			node.animate(ANIMATION_SECONDS, AnimationCurve.EaseInOut, () =>
				node.setTranslation(0, y, 0),
			).startAnimation()
		}
		hide.current = () => {
			clearTimeout(hideTimer.current)
			if (!presented.current) return
			presented.current = false
			moveTo.current(hiddenOffset)
			clearTimeout(unmountTimer.current)
			unmountTimer.current = setTimeout(() => setToast(null), ANIMATION_SECONDS * 1000)
		}
	})

	useEffect(() => {
		setToastHandlers({
			show: (params) => {
				clearTimeout(hideTimer.current)
				clearTimeout(unmountTimer.current)
				if (!presented.current) enterPending.current = true
				presented.current = true
				setToast(params)
				if (params.autoHide !== false) {
					hideTimer.current = setTimeout(
						() => hide.current(),
						params.visibilityTime ?? DEFAULT_VISIBILITY_TIME,
					)
				}
			},
			hide: () => hide.current(),
		})
		return () => {
			setToastHandlers(undefined)
			clearTimeout(hideTimer.current)
			clearTimeout(unmountTimer.current)
		}
	}, [])

	useEffect(() => {
		if (toast && enterPending.current) {
			enterPending.current = false
			moveTo.current(0)
		}
	}, [toast])

	const pan = guarded(new PanGestureRecognizer())
	pan.onPan = (recognizer, node) => {
		const { y } = recognizer.translation(node)
		if (recognizer.state === GestureRecognizerState.Changed) {
			node.setTranslation(0, Math.min(0, y), 0)
		} else if (recognizer.state === GestureRecognizerState.Ended) {
			if (y < -SWIPE_DISMISS_DISTANCE) hide.current()
			else moveTo.current(0)
		} else if (recognizer.state === GestureRecognizerState.Cancelled) {
			moveTo.current(0)
		}
	}
	const swipe = [pan]

	if (!toast) return null

	const render = config[toast.type ?? 'success']

	return (
		<View
			ref={(node) => {
				view.current = node
			}}
			layout={{
				position: 'absolute',
				top: topOffset,
				left: '50%',
				marginLeft: -TOAST_WIDTH / 2,
				width: TOAST_WIDTH,
			}}
			style={{ translateY: hiddenOffset }}
			gestureRecognizers={swipe}>
			{render({ text1: toast.text1, text2: toast.text2, onPress: toast.onPress })}
		</View>
	)
}
