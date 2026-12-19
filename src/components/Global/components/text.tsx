import { createContext, useContext, type ComponentProps, type ReactNode } from 'react'
import type { ColorValue, Text as NitroText, TextProps } from 'nitro-ui-renderer'
import { Text, type StyleProp } from 'unistyles'
import type { FontWeight } from '../../../configs/styling/fonts'
import useFont from '../../../hooks/use-font'
import { isThemeKey, type ThemeKey } from '../../../theme/resolve'
import type { FontSizeToken, FontWeightToken } from '../../../theme/tokens'
import { shared, themed } from '../../../theme/styles'

export const DecorativeTextContext = createContext(false)

export interface JTextProps {
	children?: ReactNode
	fontSize?: FontSizeToken | number
	fontWeight?: FontWeightToken | FontWeight
	italic?: boolean
	color?: ThemeKey | `$${ThemeKey}` | ColorValue
	textAlign?: 'start' | 'center' | 'end' | 'justify'
	numberOfLines?: number
	lineHeight?: number
	letterSpacing?: number | undefined
	fontVariant?: TextProps['fontVariant']
	layout?: TextProps['layout']
	style?: StyleProp
	testID?: string
	ref?: ComponentProps<typeof NitroText>['ref']
	accessibilityLabel?: string
}

export function themeKeyOf(color: unknown): ThemeKey | undefined {
	if (typeof color !== 'string') return undefined
	const key = color.startsWith('$') ? color.slice(1) : color
	return isThemeKey(key) ? key : undefined
}

function toText(children: ReactNode): string {
	if (Array.isArray(children)) return children.map(toText).join('')
	if (children == null || typeof children === 'boolean') return ''
	return String(children)
}

export default function JText({
	children,
	fontSize = '3',
	fontWeight,
	italic,
	color,
	style,
	...props
}: JTextProps) {
	const decorative = useContext(DecorativeTextContext)
	const font = useFont(fontWeight, italic)
	const key = themeKeyOf(color)
	const sizeStyle = typeof fontSize === 'number' ? undefined : shared.fontSize(fontSize)
	const rawColor = key === undefined && color !== undefined ? (color as ColorValue) : undefined

	return (
		<Text
			style={[themed.text(key ?? 'color'), sizeStyle, style]}
			font={font}
			letterSpacing={0}
			{...(typeof fontSize === 'number' ? { fontSize } : {})}
			{...(rawColor === undefined ? {} : { color: rawColor })}
			{...(decorative ? { accessible: false, isUserInteractionEnabled: false } : {})}
			{...props}>
			{toText(children)}
		</Text>
	)
}
