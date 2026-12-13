import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { View, type ViewProps, type ViewRef } from 'nitro-ui-renderer'
import { Text } from 'unistyles'
import { resolveGlyph, type MaterialDesignIconsIconName } from '../../../theme/icon-glyph'
import mdiFont from '@nitro-ui-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf'
import { usePressable } from '../../../theme/pressable'
import { ICON_PRESS_STYLES } from '../../../configs/styling/elements'
import type { ThemeKey } from '../../../theme/resolve'
import { getFontSize } from '../../../theme/helpers'
import type { FontSizeToken } from '../../../theme/tokens'
import { iconLineBox, type IconLineBox } from '../../../theme/icon-line-box'
import { themed } from '../../../theme/styles'
import { themeKeyOf } from './text'

export type { MaterialDesignIconsIconName }

export const ICON_HIT_SLOP = 10
const displayScale = getDisplayScaleSync()
const platform = Platform.OS === 'ios' ? 'ios' : 'android'

interface IconProps {
	name: MaterialDesignIconsIconName
	margin?: number | undefined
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
	ref?: React.Ref<ViewRef> | undefined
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
	ref,
}: IconProps) {
	const pressable = usePressable({
		onPress,
		onPressIn,
		disabled,
		opacity: onPress || onPressIn ? ICON_PRESS_STYLES.press : undefined,
	})

	const colorKey = disabled ? 'neutral' : (themeKeyOf(color) ?? 'color')
	const marginValue = margin ?? 0
	const slop = pressable ? ICON_HIT_SLOP : 0
	const fontSize = getFontSize(size)

	if (flex === undefined && layout === undefined) {
		const box = iconLineBox(fontSize, platform, displayScale)
		return (
			<View
				ref={ref}
				layout={{
					width: box.width === undefined ? undefined : box.width + 2 * slop,
					height: box.height + 2 * slop,
					alignItems: platform === 'ios' ? 'flex-start' : 'center',
					padding: slop,
					margin: marginValue - slop,
				}}
				accessibilityLabel={accessibilityLabel}
				gestureRecognizers={pressable}>
				<IconGlyphText
					name={name}
					size={fontSize}
					color={colorKey}
					testID={testID}
					box={box}
				/>
			</View>
		)
	}

	return (
		<View
			ref={ref}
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
			<IconGlyph name={name} size={fontSize} color={colorKey} testID={testID} />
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
	color = 'color',
	testID,
}: {
	name: MaterialDesignIconsIconName
	size: number
	color?: ThemeKey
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
			<IconGlyphText name={name} size={size} color={color} testID={testID} box={box} />
		</View>
	)
}

function IconGlyphText({
	name,
	size,
	color,
	testID,
	box,
}: {
	name: MaterialDesignIconsIconName
	size: number
	color: ThemeKey
	testID?: string | undefined
	box: IconLineBox
}) {
	return (
		<Text
			style={themed.text(color)}
			testID={testID}
			font={mdiFont}
			allowFontScaling={false}
			ellipsizeMode='clip'
			fontSize={size}
			layout={
				platform === 'ios'
					? { paddingTop: box.baselineShift, width: box.width, height: box.height }
					: { marginTop: box.baselineShift }
			}
			textAlign={platform === 'ios' ? 'start' : 'center'}>
			{resolveGlyph(name)}
		</Text>
	)
}
