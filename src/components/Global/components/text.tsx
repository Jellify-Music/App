import { createContext, useContext, type ComponentProps, type ReactNode } from 'react'
import { Text, type ColorValue, type TextProps } from 'nitro-ui-renderer'
import type { FontWeight } from '../../../configs/styling/fonts'
import useFont from '../../../hooks/use-font'
import { textColorClass, textSizeClass } from '../../../theme/classes'
import type { ThemeKey } from '../../../theme/resolve'
import type { FontSizeToken, FontWeightToken } from '../../../theme/tokens'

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
	className?: string
	fontVariant?: TextProps['fontVariant']
	layout?: TextProps['layout']
	style?: TextProps['style']
	testID?: string
	ref?: ComponentProps<typeof Text>['ref']
	accessibilityLabel?: string
}

export function themeKeyOf(color: unknown): ThemeKey | undefined {
	if (typeof color !== 'string') return undefined
	const key = color.startsWith('$') ? color.slice(1) : color
	return key in textColorClass ? (key as ThemeKey) : undefined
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
	className,
	...props
}: JTextProps) {
	const decorative = useContext(DecorativeTextContext)
	const font = useFont(fontWeight, italic)
	const key = themeKeyOf(color)
	const colorClass = textColorClass[key ?? 'color']
	const sizeClass = typeof fontSize === 'number' ? undefined : textSizeClass[fontSize]
	const rawColor = key === undefined && color !== undefined ? (color as ColorValue) : undefined

	return (
		<Text
			className={[colorClass, sizeClass, className].filter(Boolean).join(' ')}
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
