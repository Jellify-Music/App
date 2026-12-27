import { cloneElement, isValidElement, type ComponentProps, type ReactNode } from 'react'
import { View, type ColorValue, type ViewProps } from 'nitro-ui-renderer'
import { Surface, useMaterial } from 'dorisha/material'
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

	// Untinted glass unless the button asks for a theme colour, which tints it. A raw colour stays solid,
	// since only theme colours can tint a material
	const backgroundKey = themeKeyOf(backgroundColor ?? 'background')
	const tint = backgroundColor === undefined ? undefined : backgroundKey
	const material = useMaterial('button', { tint })
	const glass =
		material.kind === 'glass' && (backgroundColor === undefined || backgroundKey !== undefined)
	// Android shows presses with Dorisha's native ripple, on builds that have it
	const ripple = !glass && material.ripple !== undefined

	const pressable = usePressable({
		onPress,
		disabled,
		// Interactive glass already grows when pressed, and a ripple replaces the scale
		scale:
			scale ??
			(opacity === undefined && !glass && !ripple ? BUTTON_PRESS_STYLES.press : undefined),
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
	const borderKey = themeKeyOf(
		borderColor ?? (variant === 'outlined' ? 'borderColor' : 'transparent'),
	)
	const borderWidthPoints = borderWidth ?? 1
	// Glass views take the radius as is, and one larger than half the button draws nothing, so glass gets the
	// half height that solid views clamp FULL_RADIUS to themselves
	// Each size's height, which circular buttons also use as their width (xs's is a minimum)
	const height = typeof layout?.height === 'number' ? layout.height : circularWidth[resolvedSize]
	const cornerRadius = glass
		? Math.min(borderRadius ?? FULL_RADIUS, height / 2)
		: (borderRadius ?? FULL_RADIUS)

	const shapeStyle = [
		styles.button,
		sizeLayout[resolvedSize],
		{ padding: padding ?? 2, cornerRadius },
		circular && { width: circularWidth[resolvedSize] },
	]
	const borderStyle =
		borderKey === undefined
			? { borderColor: (borderColor ?? 'transparent') as ColorValue }
			: themed.border(borderKey)

	const content = (
		<>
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
		</>
	)

	const solidStyle = [
		...shapeStyle,
		backgroundKey === undefined
			? { background: backgroundColor as ColorValue }
			: themed.background(backgroundKey),
		borderStyle,
		disabled && styles.disabled,
		style,
	]

	const viewProps = {
		layout: { ...layout, borderWidth: borderWidthPoints },
		testID,
		accessibilityLabel,
		accessibilityRole: 'button',
		accessible: true,
		gestureRecognizers: hitSlop ? undefined : pressable,
	} as const

	const button = glass ? (
		<Surface
			material='button'
			tint={tint}
			style={[...shapeStyle, borderStyle, disabled && styles.disabled, style]}
			{...viewProps}>
			{content}
		</Surface>
	) : ripple ? (
		// The button draws its own background, which the ripple surface draws over
		<Surface material='button' style={solidStyle} {...viewProps}>
			{content}
		</Surface>
	) : (
		<StyledView style={solidStyle} {...viewProps}>
			{content}
		</StyledView>
	)

	if (!hitSlop) return button

	return (
		<View layout={{ margin: -hitSlop, padding: hitSlop }} gestureRecognizers={pressable}>
			{button}
		</View>
	)
}
