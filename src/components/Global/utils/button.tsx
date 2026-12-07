import { cloneElement, isValidElement, type ComponentProps, type ReactNode } from 'react'
import { View, type ColorValue, type ViewProps } from 'nitro-ui-renderer'
import { BUTTON_PRESS_STYLES } from '../../../configs/styling/elements'
import { usePressable } from '../../../theme/pressable'
import {
	backgroundColorClass,
	borderColorClass,
	paddingClass,
	radiusClass,
} from '../../../theme/classes'
import type { ThemeKey } from '../../../theme/resolve'
import {
	defaultSizing,
	spaceTokens,
	type RadiusToken,
	type SpaceToken,
} from '../../../theme/tokens'
import Icon from '../components/icon'
import JText, { themeKeyOf, type JTextProps } from '../components/text'
import Spinner from '../components/spinner'

type ButtonSize = keyof typeof defaultSizing.sizes

const heightClass: Record<ButtonSize, string> = {
	xs: 'min-h-[26px]',
	sm: 'h-[34px]',
	md: 'h-[38px]',
	lg: 'h-[42px]',
	xl: 'h-[50px]',
}

const gapClass: Record<ButtonSize, string> = {
	xs: 'gap-1-5',
	sm: 'gap-2',
	md: 'gap-2',
	lg: 'gap-2',
	xl: 'gap-2',
}

const widthClass: Record<ButtonSize, string> = {
	xs: 'w-[26px]',
	sm: 'w-[34px]',
	md: 'w-[38px]',
	lg: 'w-[42px]',
	xl: 'w-[50px]',
}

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
	borderWidth?: SpaceToken | undefined
	variant?: 'outlined' | undefined
	color?: JTextProps['color']
	borderRadius?: RadiusToken | undefined
	padding?: SpaceToken | undefined
	opacity?: number | undefined
	scale?: number | undefined
	hitSlop?: number | undefined
	className?: string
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
	className,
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
	const borderWidthPoints = borderWidth === undefined ? 1 : spaceTokens[borderWidth]
	const radiusStyle = circular ? 'rounded-full' : radiusClass[borderRadius ?? '2']
	const rawStyle = {
		...(backgroundKey === undefined ? { background: backgroundColor as ColorValue } : {}),
		...(borderKey === undefined
			? { borderColor: (borderColor ?? 'transparent') as ColorValue }
			: {}),
	}

	const button = (
		<View
			className={[
				'flex-row items-center justify-center',
				gapClass[resolvedSize],
				paddingClass[padding ?? '1'],
				heightClass[resolvedSize],
				circular ? widthClass[resolvedSize] : undefined,
				radiusStyle,
				backgroundColorClass[backgroundKey ?? 'background'],
				borderColorClass[borderKey ?? 'borderColor'],
				disabled ? 'opacity-50' : undefined,
				className,
			]
				.filter(Boolean)
				.join(' ')}
			layout={{ ...layout, borderWidth: borderWidthPoints }}
			testID={testID}
			accessibilityLabel={accessibilityLabel}
			style={rawStyle}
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
		</View>
	)

	if (!hitSlop) return button

	return (
		<View layout={{ margin: -hitSlop, padding: hitSlop }} gestureRecognizers={pressable}>
			{button}
		</View>
	)
}
