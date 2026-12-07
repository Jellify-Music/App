import { type ColorValue } from 'nitro-ui-renderer'
import { Spinner as NativeSpinner, SPINNER_DIAMETER, type SpinnerSize } from 'app-spinner'
import { useTheme } from '../../../theme/ThemeProvider'
import type { ThemeKey } from '../../../theme/resolve'
import { themeKeyOf } from './text'

interface SpinnerProps {
	color?: ThemeKey | ColorValue
	size?: SpinnerSize | number
}

export default function Spinner({ color, size = 'small' }: SpinnerProps) {
	const theme = useTheme()
	const key = themeKeyOf(color)
	const resolved = key ? theme[key] : color
	const diameter = typeof size === 'number' ? size : SPINNER_DIAMETER[size]

	return (
		<NativeSpinner
			size={typeof size === 'number' ? 'small' : size}
			color={resolved}
			layout={{ width: diameter, height: diameter }}
		/>
	)
}
