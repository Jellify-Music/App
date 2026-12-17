import { useEffect, useRef } from 'react'
import { processColor, View, type ColorValue, type ViewRef } from 'nitro-ui-renderer'
import { useMeasureOnLayout } from '../../hooks/use-measure-on-layout'
import { useProgress } from '../../player'
import { useTheme } from '../../theme/ThemeProvider'
import { supportedShadow } from '../../utils/shadows'
import { Easing, useAnimatedValue, useBoundRef, type Apply } from '../Global/utils/Animated'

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
	const progressValue = useAnimatedValue(
		position === 0 || totalDuration === 0 ? 0 : (position / totalDuration) * 100,
	)

	const previousPosition = useRef<number>(position)
	const width = useRef(0)
	const track = useRef<ViewRef | null>(null)

	const handleDisplayPositionChange = (newPosition: number, prevPosition: number) => {
		const timingDuration =
			Math.round(Math.abs(newPosition - (prevPosition ?? 0))) === 1 ? 1000 : 200

		progressValue.timing(totalDuration === 0 ? 0 : (newPosition / totalDuration) * 100, {
			duration: timingDuration,
			easing: Easing.linear,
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

	const applyProgress: Apply = (view, percent) =>
		view.setTranslation((percent / 100 - 1) * width.current, 0, 0)

	const bindFill = useBoundRef(progressValue, applyProgress)

	return (
		<View ref={track} layout={{ height: 2 }} style={{ background: borderColor }}>
			<View
				ref={bindFill}
				layout={{ height: '100%' }}
				style={{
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
				}}
			/>
		</View>
	)
}
