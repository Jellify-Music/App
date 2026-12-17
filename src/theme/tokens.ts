import {
	getActiveFontMetrics,
	lineBoxMetrics,
	paragraphMetrics,
	textMeasurementRounding,
	type FontMetrics,
} from 'dorisha/fonts'

export { lineBoxMetrics, textMeasurementRounding }

export const bodyLineHeights = {
	'1': 16,
	'2': 17,
	'3': 20,
	'4': 22,
	'5': 25,
	'6': 27,
	'7': 29,
	'8': 33,
	'9': 37,
	'10': 45,
	'11': 51,
	'12': 57,
	'13': 65,
	'14': 75,
	'15': 90,
	'16': 105,
} as const

// SizableText gets lineHeight = body font lineHeight['4'] (size `true`)
export const sizableTextLineBox = bodyLineHeights['4']

/** Tamagui's SizableText line box for a font size token, laid out with the selected font's metrics (#281). */
export const sizableTextMetrics = (
	fontSize: FontSizeToken,
	layout: { flex?: number; flexShrink?: number } = {},
	lineBox: number = sizableTextLineBox,
	metrics: FontMetrics = getActiveFontMetrics(),
) => lineBoxMetrics(fontSizeTokens[fontSize], lineBox, layout, metrics)

/** sizableTextMetrics for text that wraps: every line keeps the full line box. */
export const sizableParagraphMetrics = (
	fontSize: FontSizeToken,
	layout: { flex?: number; flexShrink?: number } = {},
	metrics: FontMetrics = getActiveFontMetrics(),
) => paragraphMetrics(fontSizeTokens[fontSize], sizableTextLineBox, layout, metrics)

export const defaultSizing = {
	default: 'md',
	sizes: {
		xs: {
			fontSize: '1',
			controlFontSize: '1',
			paddingInline: '2',
			paddingBlock: '1-5',
			gap: '1-5',
			radius: '1',
			px: {
				height: 24,
				icon: 12,
				square: 17,
			},
		},
		sm: {
			fontSize: '3',
			controlFontSize: '3',
			paddingInline: '3',
			paddingBlock: '2',
			gap: '2',
			radius: '2',
			px: {
				height: 32,
				icon: 16,
				square: 20,
			},
		},
		md: {
			fontSize: '3',
			controlFontSize: '3',
			paddingInline: '3-5',
			paddingBlock: '2',
			gap: '2',
			radius: '2',
			px: {
				height: 36,
				icon: 16,
				square: 22,
			},
		},
		lg: {
			fontSize: '5',
			controlFontSize: '5',
			paddingInline: '5',
			paddingBlock: '2',
			gap: '2',
			radius: '2',
			px: {
				height: 40,
				icon: 16,
				square: 25,
			},
		},
		xl: {
			fontSize: '6',
			controlFontSize: '6',
			paddingInline: '6',
			paddingBlock: '2-5',
			gap: '2-5',
			radius: '3',
			px: {
				height: 48,
				icon: 20,
				square: 28,
			},
		},
	},
} as const

export const fontSizeTokens = {
	'1': 12,
	'2': 14,
	'3': 16,
	'4': 18,
	'5': 20,
	'6': 24,
	'7': 28,
	'8': 34,
	'9': 40,
	'10': 44,
} as const

export type FontSizeToken = keyof typeof fontSizeTokens
export { fontWeightTokens, type FontWeightToken } from './font-weights'
