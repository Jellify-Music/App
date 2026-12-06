import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'
import {
	GestureRecognizerState,
	LongPressGestureRecognizer,
	processColor,
	View,
	type ViewRef,
	type ViewSpec,
} from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { AnimatedValue, useAnimatedValue, type Apply, type SpringConfig } from '../utils/Animated'
import { clamp, sliderPositionFromX, snapToStep } from '../utils/slider'
import { supportedShadow } from '../../../utils/shadows'

const HIT_SLOP = 20
const STEP_RESISTANCE = 0.3
const STEP_SPRING: SpringConfig = { stiffness: 400, damping: 22, mass: 0.8 }
const GESTURE_RELEASE_DELAY_MS = 100
const WIDTH_POLL_MS = 16
const UNBOUNDED_MOVEMENT = 100000
const THUMB_SHADOW_OPACITY = 0.75

const withOpacity = (color: string, opacity: number) => {
	const rgba = processColor(color)
	const alpha = Math.round((rgba & 0xff) * opacity)
	return ((rgba & 0xffffff00) | alpha) >>> 0
}

export interface SliderProps {
	onValueChange: (value: number) => Promise<void> | void
	/** Fires with the clamped value on every update during the drag */
	onValueUpdate?: ((value: number) => void) | undefined
	maxValue: number
	/** Snaps the slider to multiples of this interval while it's dragged or tapped */
	step?: number | undefined
	/**
	 * How far the thumb follows the finger between steps, from 0 (not at all) to 1 (all the way).
	 * Defaults to 0.3
	 */
	stepResistance?: number | undefined
	/** A number is synced to the slider whenever it changes, except mid-gesture. An AnimatedValue is driven by the caller. */
	value: number | AnimatedValue
	thumbWidth: number
	thumbShadowColor?: string | undefined
	trackHeight: number
	backgroundColor: string
	color: string
	gestureActiveRef?: RefObject<boolean> | undefined
	hitSlop?: number | undefined
	testID?: string | undefined
}

function useBind(value: AnimatedValue, apply: Apply) {
	const unbind = useRef<(() => void) | undefined>(undefined)
	return useCallback(
		(view: ViewSpec | null) => {
			unbind.current?.()
			unbind.current = view ? value.bind(view, apply) : undefined
		},
		[value, apply],
	)
}

export default function Slider({
	onValueChange,
	onValueUpdate,
	value,
	thumbWidth,
	trackHeight,
	backgroundColor,
	color,
	thumbShadowColor,
	maxValue,
	step,
	stepResistance = STEP_RESISTANCE,
	gestureActiveRef,
	hitSlop = HIT_SLOP,
	testID,
}: SliderProps) {
	const internalGestureActive = useRef(false)
	const gestureActive = gestureActiveRef ?? internalGestureActive

	const ownDisplay = useAnimatedValue(typeof value === 'number' ? value : value.value)
	const display = typeof value === 'number' ? ownDisplay : value
	const numericValue = typeof value === 'number' ? value : value.value
	const state = useRef({ value: numericValue, width: 0, moved: false })
	const latest = useRef({ onValueChange, onValueUpdate, maxValue, step, stepResistance })
	latest.current = { onValueChange, onValueUpdate, maxValue, step, stepResistance }
	const track = useRef<ViewRef | null>(null)

	const fraction = useCallback(
		(displayed: number) =>
			clamp(displayed, 0, latest.current.maxValue) / latest.current.maxValue,
		[],
	)

	const applyThumb = useCallback<Apply>(
		(view, displayed) =>
			view.setTranslation(
				fraction(displayed) * (state.current.width - thumbWidth),
				view.translation.y,
				0,
			),
		[fraction, thumbWidth],
	)
	const applyProgress = useCallback<Apply>(
		(view, displayed) =>
			view.setTranslation(
				(fraction(displayed) - 1) * state.current.width,
				view.translation.y,
				0,
			),
		[fraction],
	)

	const thumbRef = useBind(display, applyThumb)
	const progressRef = useBind(display, applyProgress)

	const measure = useCallback(() => {
		const width = track.current?.getFrame().width ?? 0
		if (width !== state.current.width) {
			state.current.width = width
			display.set(display.value)
		}
		return width
	}, [display])

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>
		const poll = () => {
			if (measure() <= 0) timer = setTimeout(poll, WIDTH_POLL_MS)
		}
		poll()
		return () => clearTimeout(timer)
	}, [measure])

	useEffect(() => {
		if (typeof value !== 'number' || gestureActive.current) return
		state.current.value = value
		display.set(value)
	}, [value, display, gestureActive])

	const moveTo = useCallback(
		(position: number, released = false) => {
			const { maxValue: max, step: stepSize, stepResistance: resistance } = latest.current
			if (!stepSize || stepSize <= 0) {
				state.current.value = position
				display.set(position)
				return position
			}
			const snapped = snapToStep(position, stepSize, max)
			const pull = released ? 0 : (position - snapped) * resistance
			const previous = state.current.value
			state.current.value = snapped
			if (snapped !== previous || released) display.spring(snapped + pull, STEP_SPRING)
			else display.set(snapped + pull)
			return snapped
		},
		[display],
	)

	const gesture = useMemo(() => {
		const positionOf = (recognizer: LongPressGestureRecognizer) => {
			const view = track.current
			if (!view) return 0
			const width = measure()
			return sliderPositionFromX(recognizer.location(view).x, width, latest.current.maxValue)
		}

		const commit = async (position: number) => {
			const clamped = clamp(position, 0, latest.current.maxValue)
			try {
				await latest.current.onValueChange(clamped)
			} catch (error) {
				console.error('Error updating Slider value:', error)
			} finally {
				setTimeout(() => {
					gestureActive.current = false
				}, GESTURE_RELEASE_DELAY_MS)
			}
		}

		const recognizer = new LongPressGestureRecognizer()
		recognizer.minimumPressDuration = 0
		recognizer.allowableMovement = UNBOUNDED_MOVEMENT
		recognizer.onLongPress = (r) => {
			switch (r.state) {
				case GestureRecognizerState.Began:
					gestureActive.current = true
					state.current.moved = false
					moveTo(positionOf(r))
					return
				case GestureRecognizerState.Changed: {
					state.current.moved = true
					const position = moveTo(positionOf(r))
					latest.current.onValueUpdate?.(position)
					return
				}
				case GestureRecognizerState.Ended:
					void commit(moveTo(positionOf(r), true))
					return
				case GestureRecognizerState.Cancelled:
					if (state.current.moved) void commit(moveTo(positionOf(r), true))
					else gestureActive.current = false
					return
			}
		}
		return recognizer
	}, [measure, moveTo, gestureActive])

	useEffect(() => () => gesture.dispose(), [gesture])

	const boxHeight = (trackHeight + hitSlop) * 2
	const radius = trackHeight / 2
	const shadow =
		Platform.OS === 'ios' && thumbShadowColor
			? [
					{
						color: withOpacity(thumbShadowColor, THUMB_SHADOW_OPACITY),
						offsetX: 0,
						offsetY: thumbWidth / 2,
						blurRadius: thumbWidth / 2,
					},
				]
			: undefined

	return (
		<View
			layout={{
				height: boxHeight,
				marginVertical: -hitSlop,
				marginHorizontal: -hitSlop,
			}}
			gestureRecognizers={[gesture]}
			testID={testID}>
			<View
				ref={track}
				layout={{
					position: 'absolute',
					left: hitSlop,
					right: hitSlop,
					top: (boxHeight - trackHeight) / 2,
					height: trackHeight,
					overflow: 'hidden',
				}}
				style={{ background: backgroundColor, cornerRadius: radius }}>
				<View
					ref={progressRef}
					layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
					style={{ background: color, cornerRadius: radius }}
				/>
			</View>
			<View
				ref={thumbRef}
				layout={{
					position: 'absolute',
					left: hitSlop,
					top: (boxHeight - thumbWidth) / 2,
					width: thumbWidth,
					height: thumbWidth,
				}}
				style={{
					background: color,
					cornerRadius: thumbWidth / 2,
					boxShadow: supportedShadow(shadow),
				}}
			/>
		</View>
	)
}
