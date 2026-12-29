import { useEffect, useRef } from 'react'
import { Animated, useAnimatedStyle, useAnimatedValue } from 'app-animations'
import {
	AnimationCurve,
	processColor,
	View,
	type ColorValue,
	type ViewRef,
} from 'nitro-ui-renderer'
import { useMeasureOnLayout } from '../../hooks/use-measure-on-layout'
import { useProgress } from '../../player'
import { useTheme } from '../../theme/ThemeProvider'
import { supportedShadow } from '../../utils/shadows'
import { sliderFraction } from '../Global/utils/slider'

const FILL_RADIUS = 8
const SHADOW_OPACITY = 0.75

const withOpacity = (color: ColorValue, opacity: number) => {
	const rgba = processColor(color)
	const alpha = Math.round((rgba & 0xff) * opacity)
	return ((rgba & 0xffffff00) | alpha) >>> 0
}

export default function MiniPlayerProgress(): React.JSX.Element {
	const { position, totalDuration } = useProgress()
	const { borderColor, primary, shadowColor } = useTheme()
	const progressValue = useAnimatedValue(sliderFraction(position, totalDuration) * 100)

	const previousPosition = useRef<number>(position)
	const width = useRef(0)
	const track = useRef<ViewRef | null>(null)

	const handleDisplayPositionChange = (newPosition: number, prevPosition: number) => {
		const duration = Math.round(Math.abs(newPosition - (prevPosition ?? 0))) === 1 ? 1 : 0.2

		progressValue.animateTo(sliderFraction(newPosition, totalDuration) * 100, {
			duration,
			curve: AnimationCurve.Linear,
		})

		previousPosition.current = newPosition
	}

	useEffect(() => {
		handleDisplayPositionChange(position, previousPosition.current)
	}, [position])

	const measure = () => {
		const measured = track.current?.getFrame().width ?? 0
		if (measured > 0 && measured !== width.current) {
			width.current = measured
			progressValue.set(progressValue.value)
		}
		return measured
	}

	useMeasureOnLayout(measure)

	const fill = useAnimatedStyle(progressValue, (percent) => ({
		translateX: (percent / 100 - 1) * width.current,
	}))

	return (
		<View ref={track} layout={{ height: 2 }} style={{ background: borderColor }}>
			<Animated.View
				layout={{ height: '100%' }}
				style={[
					{
						background: primary,
						cornerRadius: FILL_RADIUS,
						boxShadow: supportedShadow([
							{
								offsetX: 4,
								offsetY: 0,
								blurRadius: 2,
								color: withOpacity(shadowColor, SHADOW_OPACITY),
							},
						]),
					},
					fill,
				]}
			/>
		</View>
	)
}
