import '../dorisha'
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

export const headingFontSizes = {
	'1': 12,
	'2': 13,
	'3': 14,
	'4': 15,
	'5': 16,
	'6': 18,
	'7': 22,
	'8': 26,
	'9': 30,
	'10': 40,
	'11': 46,
	'12': 52,
	'13': 60,
	'14': 70,
	'15': 85,
	'16': 100,
} as const

export const headingLineHeights = {
	'1': 18,
	'2': 20,
	'3': 21,
	'4': 22,
	'5': 23,
	'6': 25,
	'7': 30,
	'8': 34,
	'9': 39,
	'10': 50,
	'11': 57,
	'12': 63,
	'13': 72,
	'14': 83,
	'15': 100,
	'16': 117,
} as const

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

export const colorTokens = {
	dangerDark: '#FF066F',
	dangerLight: '#B30077',
	warningDark: '#FF6625',
	warningLight: '#a93300ff',
	purpleDark: '#0C0622',
	tealLight: 'rgba(16, 175, 141, 1)',
	tealDark: 'rgba(87, 233, 201, 1)',
	purple: '#100538',
	purpleGray: '#66617B',

	amethyst: 'rgba(126, 114, 175, 1)',
	amethyst25: 'rgba(126, 114, 175, 0.25)',
	amethyst50: 'rgba(126, 114, 175, 0.5)',
	amethyst75: 'rgba(126, 114, 175, 0.75)',

	secondaryDark: 'rgba(75, 125, 215, 1)',
	secondaryLight: 'rgba(0, 58, 159, 1)',

	primaryLight: '#4b0fd6ff',
	primaryDark: '#887BFF',
	white: '#ffffff',
	neutral: '#77748E',
	offwhite: '#ececec',

	darkBackground: 'rgba(25, 24, 28, 1)',
	darkBackground75: 'rgba(25, 24, 28, 0.75)',
	darkBackground50: 'rgba(25, 24, 28, 0.5)',
	darkBackground25: 'rgba(25, 24, 28, 0.25)',

	darkBorder: '#CEAAFF',

	lightBackground: 'rgb(235, 221, 255)',
	lightBackground75: 'rgba(235, 221, 255, 0.75)',
	lightBackground50: 'rgba(235, 221, 255, 0.5)',
	lightBackground25: 'rgba(235, 221, 255, 0.25)',

	black: '#000000',
	black10: 'rgba(0, 0, 0, 0.1)',
	black25: 'rgba(0, 0, 0, 0.25)',
	black50: 'rgba(0, 0, 0, 0.5)',
	black75: 'rgba(0, 0, 0, 0.75)',

	lightTranslucent: 'rgba(255, 255, 255, 0.75)',
	darkTranslucent: 'rgba(0, 0, 0, 0.5)',
} as const

export type FontSizeToken = keyof typeof fontSizeTokens
export { fontWeightTokens, type FontWeightToken } from './font-weights'
export type ColorToken = keyof typeof colorTokens
