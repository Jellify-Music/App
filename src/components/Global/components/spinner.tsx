import { type ColorValue } from 'nitro-ui-renderer'
import { Spinner as NativeSpinner, SPINNER_DIAMETER, type SpinnerSize } from 'app-spinner'
import { useTheme } from '../../../theme/ThemeProvider'
import type { ThemeKey } from '../../../theme/resolve'
import { themeKeyOf } from './text'

interface SpinnerProps {
	color?: ThemeKey | ColorValue
	size?: SpinnerSize
}

export default function Spinner({ color, size = 'small' }: SpinnerProps) {
	const theme = useTheme()
	const key = themeKeyOf(color)
	const resolved = key ? theme[key] : color
	const diameter = SPINNER_DIAMETER[size]

	return (
		<NativeSpinner
			size={size}
			color={resolved}
			layout={{ width: diameter, height: diameter }}
		/>
	)
}
