import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { Text, View, type ViewProps } from 'nitro-ui-renderer'
import { resolveGlyph, type MaterialDesignIconsIconName } from '../../../theme/icon-glyph'
import mdiFont from '../../../../assets/fonts/MaterialDesignIcons.ttf'
import { usePressable } from '../../../theme/pressable'
import { ICON_PRESS_STYLES } from '../../../configs/styling/elements'
import { textColorClass } from '../../../theme/classes'
import type { ThemeKey } from '../../../theme/resolve'
import { getFontSize } from '../../../theme/helpers'
import { spaceTokens, type FontSizeToken, type SpaceToken } from '../../../theme/tokens'
import { iconLineBox } from '../../../theme/icon-line-box'
import { themeKeyOf } from './text'

export type { MaterialDesignIconsIconName }

export const ICON_HIT_SLOP = 10
const displayScale = getDisplayScaleSync()
const platform = Platform.OS === 'ios' ? 'ios' : 'android'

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
	accessibilityLabel?: string | undefined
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
	accessibilityLabel,
}: IconProps) {
	const pressable = usePressable({
		onPress,
		onPressIn,
		disabled,
		opacity: onPress || onPressIn ? ICON_PRESS_STYLES.press : undefined,
	})

	const colorClass = disabled ? 'text-neutral' : textColorClass[themeKeyOf(color) ?? 'color']
	const marginValue = typeof margin === 'number' ? margin : margin ? spaceTokens[margin] : 0
	const slop = pressable ? ICON_HIT_SLOP : 0
	const fontSize = getFontSize(size)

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
			accessibilityLabel={accessibilityLabel}
			gestureRecognizers={pressable}>
			<IconGlyph name={name} size={fontSize} className={colorClass} testID={testID} />
		</View>
	)
}

export function iconGlyphSize(size: number): { width: number; height: number } {
	const box = iconLineBox(size, platform, displayScale)
	return {
		width: box.width ?? Math.ceil(Math.fround(size) * Math.fround(displayScale)) / displayScale,
		height: box.height,
	}
}

export function IconGlyph({
	name,
	size,
	className,
	color,
	testID,
}: {
	name: MaterialDesignIconsIconName
	size: number
	className?: string
	color?: string
	testID?: string | undefined
}) {
	const box = iconLineBox(size, platform, displayScale)

	return (
		<View
			layout={{
				width: box.width,
				height: box.height,
				alignItems: platform === 'ios' ? 'flex-start' : 'center',
			}}>
			<Text
				className={className}
				{...(color === undefined ? {} : { color })}
				testID={testID}
				font={mdiFont}
				allowFontScaling={false}
				ellipsizeMode='clip'
				fontSize={size}
				layout={{ marginTop: box.baselineShift }}
				textAlign='center'>
				{resolveGlyph(name)}
			</Text>
		</View>
	)
}
