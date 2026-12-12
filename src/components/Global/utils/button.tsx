import { cloneElement, isValidElement, type ComponentProps, type ReactNode } from 'react'
import { View, type ColorValue, type ViewProps } from 'nitro-ui-renderer'
import { StyleSheet, View as StyledView, type StyleProp } from 'unistyles'
import { BUTTON_PRESS_STYLES } from '../../../configs/styling/elements'
import { usePressable } from '../../../theme/pressable'
import type { ThemeKey } from '../../../theme/resolve'
import { FULL_RADIUS, themed } from '../../../theme/styles'
import { defaultSizing } from '../../../theme/tokens'
import Icon from '../components/icon'
import JText, { themeKeyOf, type JTextProps } from '../components/text'
import Spinner from '../components/spinner'

type ButtonSize = keyof typeof defaultSizing.sizes

const sizeLayout = {
	xs: { minHeight: 26, gap: 4 },
	sm: { height: 34, gap: 7 },
	md: { height: 38, gap: 7 },
	lg: { height: 42, gap: 7 },
	xl: { height: 50, gap: 7 },
} as const satisfies Record<ButtonSize, object>

const circularWidth: Record<ButtonSize, number> = {
	xs: 26,
	sm: 34,
	md: 38,
	lg: 42,
	xl: 50,
}

const styles = StyleSheet.create({
	button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
	disabled: { opacity: 0.5 },
})

interface ButtonProps {
	children?: ReactNode
	onPress?: (() => void) | undefined
	disabled?: boolean | undefined
	danger?: boolean | undefined
	pending?: boolean | undefined
	circular?: boolean | undefined
	size?: ButtonSize | undefined
	icon?: ReactNode
	backgroundColor?: ThemeKey | ColorValue | undefined
	borderColor?: ThemeKey | ColorValue | undefined
	borderWidth?: number | undefined
	variant?: 'outlined' | undefined
	color?: JTextProps['color']
	borderRadius?: number | undefined
	padding?: number | undefined
	opacity?: number | undefined
	scale?: number | undefined
	hitSlop?: number | undefined
	style?: StyleProp
	layout?: ViewProps['layout']
	testID?: string | undefined
	accessibilityLabel?: string | undefined
}

export default function Button({
	children,
	onPress,
	disabled,
	pending,
	circular,
	size,
	icon,
	backgroundColor,
	borderColor,
	borderWidth,
	variant,
	color,
	borderRadius,
	padding,
	opacity,
	scale,
	hitSlop,
	style,
	layout,
	testID,
	accessibilityLabel,
}: ButtonProps) {
	const resolvedSize = size ?? defaultSizing.default

	const pressable = usePressable({
		onPress,
		disabled,
		scale: scale ?? (opacity === undefined ? BUTTON_PRESS_STYLES.press : undefined),
		opacity,
	})

	const sizedIcon =
		isValidElement<ComponentProps<typeof Icon> | ComponentProps<typeof Spinner>>(icon) &&
		(icon.type === Icon || icon.type === Spinner)
			? cloneElement(icon, {
					size: defaultSizing.sizes[resolvedSize].px.icon,
					color: 'color',
					...icon.props,
				})
			: icon

	const labelColor = backgroundColor ? 'background' : (color ?? 'color')
	const backgroundKey = themeKeyOf(backgroundColor ?? 'background')
	const borderKey = themeKeyOf(
		borderColor ?? (variant === 'outlined' ? 'borderColor' : 'transparent'),
	)
	const borderWidthPoints = borderWidth ?? 1
	const cornerRadius = circular ? FULL_RADIUS : (borderRadius ?? 5)

	const button = (
		<StyledView
			style={[
				styles.button,
				sizeLayout[resolvedSize],
				{ padding: padding ?? 2, cornerRadius },
				circular && { width: circularWidth[resolvedSize] },
				backgroundKey === undefined
					? { background: backgroundColor as ColorValue }
					: themed.background(backgroundKey),
				borderKey === undefined
					? { borderColor: (borderColor ?? 'transparent') as ColorValue }
					: themed.border(borderKey),
				disabled && styles.disabled,
				style,
			]}
			layout={{ ...layout, borderWidth: borderWidthPoints }}
			testID={testID}
			accessibilityLabel={accessibilityLabel}
			accessibilityRole='button'
			accessible
			gestureRecognizers={hitSlop ? undefined : pressable}>
			{sizedIcon}
			{pending ? (
				<Spinner color='background' />
			) : typeof children === 'string' || typeof children === 'number' ? (
				<JText color={labelColor} fontSize='3' fontWeight='6'>
					{children}
				</JText>
			) : (
				children
			)}
		</StyledView>
	)

	if (!hitSlop) return button

	return (
		<View layout={{ margin: -hitSlop, padding: hitSlop }} gestureRecognizers={pressable}>
			{button}
		</View>
	)
}
