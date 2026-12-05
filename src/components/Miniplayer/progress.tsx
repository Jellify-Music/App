import { useEffect, useRef } from 'react'
import { processColor, View, type ViewRef } from 'nitro-ui-renderer'
import useAppActive from '../../hooks/use-app-active'
import { useProgress } from '../../player'
import { useTheme } from '../../theme/ThemeProvider'
import { colorTokens, sizeTokens } from '../../theme/tokens'
import { supportedShadow } from '../../utils/shadows'
import { Easing, useAnimatedValue, useBoundRef, type Apply } from '../Global/utils/Animated'

const WIDTH_POLL_MS = 16
const FILL_RADIUS = 8
const SHADOW_OPACITY = 0.75

const withOpacity = (color: string, opacity: number) => {
	const rgba = processColor(color)
	const alpha = Math.round((rgba & 0xff) * opacity)
	return ((rgba & 0xffffff00) | alpha) >>> 0
}

export default function MiniPlayerProgress(): React.JSX.Element {
	const { position, totalDuration } = useProgress()
	const theme = useTheme()
	const progressValue = useAnimatedValue(
		position === 0 || totalDuration === 0 ? 0 : (position / totalDuration) * 100,
	)

	const previousPosition = useRef<number>(position)
	const width = useRef(0)
	const track = useRef<ViewRef | null>(null)

	const isAppActive = useAppActive()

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
		if (isAppActive) {
			handleDisplayPositionChange(position, previousPosition.current)
		}
	}, [position, isAppActive])

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>
		const poll = () => {
			const measured = track.current?.getFrame().width ?? 0
			if (measured <= 0) {
				timer = setTimeout(poll, WIDTH_POLL_MS)
				return
			}
			width.current = measured
			progressValue.set(progressValue.value)
		}
		poll()
		return () => clearTimeout(timer)
	}, [progressValue])

	const applyProgress: Apply = (view, percent) =>
		view.setTranslation((percent / 100 - 1) * width.current, 0, 0)

	const bindFill = useBoundRef(progressValue, applyProgress)

	return (
		<View
			ref={track}
			layout={{ height: sizeTokens['0-25'] }}
			style={{ background: theme.borderColor }}>
			<View
				ref={bindFill}
				layout={{ height: '100%' }}
				style={{
					background: theme.primary,
					cornerRadius: FILL_RADIUS,
					boxShadow: supportedShadow([
						{
							offsetX: 4,
							offsetY: 0,
							blurRadius: 2,
							color: withOpacity(colorTokens.darkBackground75, SHADOW_OPACITY),
						},
					]),
				}}
			/>
		</View>
	)
}
