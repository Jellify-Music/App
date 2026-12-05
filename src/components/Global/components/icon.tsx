import { Text, View, type ViewProps } from 'nitro-ui-renderer'
import { resolveGlyph, type MaterialDesignIconsIconName } from '../../../theme/icon-glyph'
import mdiFont from '../../../../assets/fonts/MaterialDesignIcons.ttf'
import { usePressable } from '../../../theme/pressable'
import { ICON_PRESS_STYLES } from '../../../configs/styling/elements'
import { textColorClass } from '../../../theme/classes'
import type { ThemeKey } from '../../../theme/resolve'
import { getFontSize } from '../../../theme/helpers'
import { spaceTokens, type FontSizeToken, type SpaceToken } from '../../../theme/tokens'
import { themeKeyOf } from './text'

export type { MaterialDesignIconsIconName }

const HIT_SLOP = 10

interface IconProps {
	name: MaterialDesignIconsIconName
	margin?: SpaceToken | number | undefined
	size?: FontSizeToken | number
	disabled?: boolean
	color?: ThemeKey | `$${ThemeKey}` | undefined
	flex?: number | undefined
	onPress?: (() => void) | undefined
	onPressIn?: (() => void) | undefined
	testID?: string | undefined
	textOutline?: 'none' | 'strong'
	layout?: ViewProps['layout']
}

export default function Icon({
	name,
	margin,
	onPress,
	onPressIn,
	size = '8',
	disabled,
	color,
	flex,
	layout,
	testID,
}: IconProps) {
	const pressable = usePressable({
		onPress,
		onPressIn,
		disabled,
		opacity: onPress || onPressIn ? ICON_PRESS_STYLES.press : undefined,
	})

	const colorClass = disabled ? 'text-neutral' : textColorClass[themeKeyOf(color) ?? 'color']
	const marginValue = typeof margin === 'number' ? margin : margin ? spaceTokens[margin] : 0
	const slop = pressable ? HIT_SLOP : 0

	return (
		<View
			layout={{
				flex,
				alignItems: 'center',
				justifyContent: 'center',
				padding: slop,
				margin: marginValue - slop,
				...layout,
			}}
			gestureRecognizers={pressable}>
			<Text
				className={colorClass}
				testID={testID}
				font={mdiFont}
				fontSize={getFontSize(size)}
				textAlign='center'>
				{resolveGlyph(name)}
			</Text>
		</View>
	)
}
