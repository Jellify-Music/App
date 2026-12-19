import { ProgressRing } from 'app-vectorgraphics'
import { useTheme } from '../../../../theme/ThemeProvider'

interface CircularProgressIndicatorProps {
	size?: number
	strokeWidth?: number
	/** Progress value between 0 and 1 */
	progress: number
}

export default function CircularProgressIndicator({
	size = 40,
	strokeWidth = 4,
	progress,
}: CircularProgressIndicatorProps) {
	const { success } = useTheme()

	return (
		<ProgressRing
			progress={progress}
			strokeWidth={strokeWidth}
			color={success}
			layout={{ width: size, height: size }}
		/>
	)
}
