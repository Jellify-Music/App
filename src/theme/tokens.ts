import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'

export const sizeTokens = {
	'0': 0,
	'1': 20,
	'2': 28,
	'3': 36,
	'4': 44,
	'5': 52,
	'6': 64,
	'7': 74,
	'8': 84,
	'9': 94,
	'10': 104,
	'11': 124,
	'12': 144,
	'13': 164,
	'14': 184,
	'15': 204,
	'16': 224,
	'17': 224,
	'18': 244,
	'19': 264,
	'20': 284,
	'0-25': 2,
	'0-5': 4,
	'0-75': 8,
	'1-5': 24,
	'2-5': 32,
	'3-5': 40,
	'4-5': 48,
} as const

export const spaceTokens = {
	'0': 0,
	'1': 2,
	'2': 7,
	'3': 13,
	'4': 18,
	'5': 24,
	'6': 32,
	'7': 39,
	'8': 46,
	'9': 53,
	'10': 60,
	'11': 74,
	'12': 88,
	'13': 102,
	'14': 116,
	'15': 130,
	'16': 144,
	'17': 144,
	'18': 158,
	'19': 172,
	'20': 186,
	'0-25': 0.5,
	'0-5': 1,
	'0-75': 1.5,
	'1-5': 4,
	'2-5': 10,
	'3-5': 16,
	'4-5': 21,
	'-1': -2,
	'-2': -7,
	'-3': -13,
	'-4': -18,
	'-5': -24,
	'-6': -32,
	'-7': -39,
	'-8': -46,
	'-9': -53,
	'-10': -60,
	'-11': -74,
	'-12': -88,
	'-13': -102,
	'-14': -116,
	'-15': -130,
	'-16': -144,
	'-17': -144,
	'-18': -158,
	'-19': -172,
	'-20': -186,
	'-0-25': -0.5,
	'-0-5': -1,
	'-0-75': -1.5,
	'-1-5': -4,
	'-2-5': -10,
	'-3-5': -16,
	'-4-5': -21,
} as const

export const radiusTokens = {
	'0': 0,
	'1': 3,
	'2': 5,
	'3': 7,
	'4': 9,
	'5': 10,
	'6': 16,
	'7': 19,
	'8': 22,
	'9': 26,
	'10': 34,
	'11': 42,
	'12': 50,
} as const

export const zIndexTokens = {
	'0': 0,
	'1': 100,
	'2': 200,
	'3': 300,
	'4': 400,
	'5': 500,
} as const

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

const displayScale = getDisplayScaleSync()

const ceilToPixel = (points: number) => Math.ceil(points * displayScale - 1e-6) / displayScale

/** React Native's iOS text measurement rounding (`TextMeasurementRounding.h`). */
export const textMeasurementRounding = (points: number) =>
	Math.ceil((points + 0.001) * displayScale) / displayScale

const FIGTREE_LINE_EM = 1.2
const FIGTREE_ASCENT_EM = 0.95

// iOS: RN centres glyphs in a taller line box and rounds their baseline up to a pixel; NitroUI puts all the leading above them and rounds to the nearest pixel (#281)
export const lineBoxMetrics = (
	fontSize: number,
	lineBox: number,
	layout: { flex?: number; flexShrink?: number; flexGrow?: number } = {},
) => {
	if (Platform.OS !== 'ios') return { lineHeight: lineBox, layout }
	const line = fontSize * FIGTREE_LINE_EM
	const ascent = fontSize * FIGTREE_ASCENT_EM
	const baseline = ceilToPixel((lineBox - line) / 2 + ascent)
	const lineHeight = lineBox > line ? line + baseline - ascent - 0.001 : lineBox
	const paddingBottom = textMeasurementRounding(lineBox) - ceilToPixel(lineHeight)
	return { lineHeight, layout: { ...layout, paddingBottom } }
}

export const sizableTextMetrics = (
	fontSize: FontSizeToken,
	layout: { flex?: number; flexShrink?: number } = {},
	lineBox: number = sizableTextLineBox,
) => lineBoxMetrics(fontSizeTokens[fontSize], lineBox, layout)

/** sizableTextMetrics for text that wraps: every line keeps the full line box. */
export const sizableParagraphMetrics = (
	fontSize: FontSizeToken,
	layout: { flex?: number; flexShrink?: number } = {},
) => {
	if (Platform.OS !== 'ios') return { lineHeight: sizableTextLineBox, layout }
	const above = (sizableTextLineBox - fontSizeTokens[fontSize] * 1.2) / 2
	return {
		lineHeight: sizableTextLineBox,
		layout: {
			...layout,
			marginTop: -above,
			paddingBottom: above + textMeasurementRounding(sizableTextLineBox) - sizableTextLineBox,
		},
	}
}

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

export const fontWeightTokens = {
	'4': '300',
	'6': '600',
	'8': '900',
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

export type SizeToken = keyof typeof sizeTokens
export type SpaceToken = keyof typeof spaceTokens
export type RadiusToken = keyof typeof radiusTokens
export type FontSizeToken = keyof typeof fontSizeTokens
export type FontWeightToken = keyof typeof fontWeightTokens
export type ColorToken = keyof typeof colorTokens
