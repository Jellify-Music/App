import { useEffect, useInsertionEffect, useRef, type RefObject } from 'react'
import { Animated, useAnimatedStyle, useAnimatedValue } from 'app-animations'
import {
	GestureRecognizerState,
	LongPressGestureRecognizer,
	processColor,
	View,
	type ViewRef,
} from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { clamp, sliderPositionFromX, snapToStep } from '../utils/slider'
import { supportedShadow } from '../../../utils/shadows'
import { useMeasureOnLayout } from '../../../hooks/use-measure-on-layout'
import { guarded } from '../../../utils/logging/globalErrorHandler'

export const SLIDER_HIT_SLOP = 20
const STEP_RESISTANCE = 0.3
const STEP_SPRING = { duration: 0.433, dampingRatio: 0.615 }
const GESTURE_RELEASE_DELAY_MS = 100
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
	/** A number is synced to the slider whenever it changes, except mid-gesture. An Animated.Value is driven by the caller. */
	value: number | Animated.Value
	thumbWidth: number
	thumbShadowColor?: string | undefined
	trackHeight: number
	backgroundColor: string
	color: string
	gestureActiveRef?: RefObject<boolean> | undefined
	hitSlop?: number | undefined
	/**
	 * Runs the slider bottom to top instead of left to right, filling its parent's height.
	 * `trackHeight` is then the track's thickness
	 */
	vertical?: boolean | undefined
	testID?: string | undefined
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
	hitSlop = SLIDER_HIT_SLOP,
	vertical = false,
	testID,
}: SliderProps) {
	const internalGestureActive = useRef(false)
	const activeGestureRef = gestureActiveRef ?? internalGestureActive

	const ownDisplay = useAnimatedValue(typeof value === 'number' ? value : value.value)
	const display = typeof value === 'number' ? ownDisplay : value
	const numericValue = typeof value === 'number' ? value : value.value
	// `length` is the track's width, or its height when vertical
	const state = useRef({ value: numericValue, length: 0, moved: false })
	const latest = useRef({ onValueChange, onValueUpdate, maxValue, step, stepResistance })
	useInsertionEffect(() => {
		latest.current = { onValueChange, onValueUpdate, maxValue, step, stepResistance }
	})
	const track = useRef<ViewRef | null>(null)

	const fraction = (displayed: number) =>
		clamp(displayed, 0, latest.current.maxValue) / latest.current.maxValue

	// Vertical sliders grow upwards, so their thumb and fill move up from the bottom
	const thumb = useAnimatedStyle(display, (displayed) =>
		vertical
			? { translateY: (1 - fraction(displayed)) * (state.current.length - thumbWidth) }
			: { translateX: fraction(displayed) * (state.current.length - thumbWidth) },
	)
	const progress = useAnimatedStyle(display, (displayed) =>
		vertical
			? { translateY: (1 - fraction(displayed)) * state.current.length }
			: { translateX: (fraction(displayed) - 1) * state.current.length },
	)

	const measure = () => {
		const frame = track.current?.getFrame()
		const length = (vertical ? frame?.height : frame?.width) ?? 0
		if (length !== state.current.length) {
			state.current.length = length
			display.set(display.value)
		}
		return length
	}

	useMeasureOnLayout(measure)

	const moveTo = (position: number, released = false) => {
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
		if (snapped !== previous || released) display.animateTo(snapped + pull, STEP_SPRING)
		else display.set(snapped + pull)
		return snapped
	}

	const positionOf = (recognizer: LongPressGestureRecognizer) => {
		const view = track.current
		if (!view) return 0
		const length = measure()
		const { x, y } = recognizer.location(view)
		return sliderPositionFromX(vertical ? length - y : x, length, latest.current.maxValue)
	}

	const commit = async (position: number) => {
		const clamped = clamp(position, 0, latest.current.maxValue)
		try {
			await latest.current.onValueChange(clamped)
		} catch (error) {
			console.error('Error updating Slider value:', error)
		}
		setTimeout(() => {
			activeGestureRef.current = false
		}, GESTURE_RELEASE_DELAY_MS)
	}

	const recognizer = guarded(new LongPressGestureRecognizer())
	recognizer.minimumPressDuration = 0
	recognizer.allowableMovement = UNBOUNDED_MOVEMENT
	recognizer.onLongPress = (r) => {
		switch (r.state) {
			case GestureRecognizerState.Began:
				activeGestureRef.current = true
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
				else activeGestureRef.current = false
				return
		}
	}
	const gesture = recognizer

	useEffect(() => () => gesture.dispose(), [gesture])

	useEffect(() => {
		if (typeof value !== 'number' || activeGestureRef.current) return
		state.current.value = value
		display.set(value)
	}, [value, display, activeGestureRef])

	// How far the box reaches across the track: the track plus its hit slop on either side
	const boxBreadth = (trackHeight + hitSlop) * 2
	const radius = trackHeight / 2
	const shadow =
		Platform.OS === 'ios' && thumbShadowColor
			? [
					{
						color: withOpacity(thumbShadowColor, THUMB_SHADOW_OPACITY),
						offsetX: 0,
						offsetY: thumbWidth / 2,
						blurRadius: thumbWidth,
					},
				]
			: undefined

	const across = (size: number) => (boxBreadth - size) / 2

	return (
		<View
			layout={
				vertical
					? { width: boxBreadth, flex: 1, margin: -hitSlop }
					: { height: boxBreadth, marginVertical: -hitSlop, marginHorizontal: -hitSlop }
			}
			gestureRecognizers={[gesture]}
			testID={testID}>
			<View
				ref={track}
				layout={
					vertical
						? {
								position: 'absolute',
								top: hitSlop,
								bottom: hitSlop,
								left: across(trackHeight),
								width: trackHeight,
								overflow: 'hidden',
							}
						: {
								position: 'absolute',
								left: hitSlop,
								right: hitSlop,
								top: across(trackHeight),
								height: trackHeight,
								overflow: 'hidden',
							}
				}
				style={{ background: backgroundColor, cornerRadius: radius }}>
				<Animated.View
					layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
					style={[{ background: color, cornerRadius: radius }, progress]}
				/>
			</View>
			<Animated.View
				layout={{
					position: 'absolute',
					left: vertical ? across(thumbWidth) : hitSlop,
					top: vertical ? hitSlop : across(thumbWidth),
					width: thumbWidth,
					height: thumbWidth,
				}}
				style={[
					{
						background: color,
						cornerRadius: thumbWidth / 2,
						boxShadow: supportedShadow(shadow),
					},
					thumb,
				]}
			/>
		</View>
	)
}
