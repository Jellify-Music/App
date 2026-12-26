import { ProgressRing } from 'app-vectorgraphics'
import { View } from 'nitro-ui-renderer'
import { useTheme } from '../../../../theme/ThemeProvider'

interface CircularProgressIndicatorProps {
	size?: number
	strokeWidth?: number
	/** Progress value between 0 and 1 */
	progress: number
	/** Draws the rest of the circle faintly, so that it shows before there is any progress. */
	tracked?: boolean
}

export default function CircularProgressIndicator({
	size = 40,
	strokeWidth = 4,
	progress,
	tracked,
}: CircularProgressIndicatorProps) {
	const { success } = useTheme()

	const ring = (value: number) => (
		<ProgressRing
			progress={value}
			strokeWidth={strokeWidth}
			color={success}
			layout={{ width: size, height: size }}
		/>
	)

	if (!tracked) return ring(progress)

	return (
		<View layout={{ width: size, height: size }}>
			<View style={{ opacity: 0.25 }} layout={{ position: 'absolute' }}>
				{ring(1)}
			</View>
			<View layout={{ position: 'absolute' }}>{ring(progress)}</View>
		</View>
	)
}
