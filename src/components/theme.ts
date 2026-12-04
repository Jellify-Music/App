import { PRESET_PALETTES } from '../configs/styling/themes'
import type { ColorPreset } from '../types/theme'

export interface NavigationTheme {
	dark: boolean
	colors: {
		primary: string
		background: string
		card: string
		text: string
		border: string
		notification: string
	}
	fonts: Fonts
}

interface Fonts {
	regular: FontStyle
	medium: FontStyle
	bold: FontStyle
	heavy: FontStyle
}

interface FontStyle {
	fontFamily: string
	fontWeight:
		'normal' | 'bold' | '200' | '900' | '100' | '500' | '300' | '400' | '600' | '700' | '800'
}

const DarkColors = {
	primary: 'rgb(10, 132, 255)',
	background: 'rgb(1, 1, 1)',
	card: 'rgb(18, 18, 18)',
	text: 'rgb(229, 229, 231)',
	border: 'rgb(39, 39, 41)',
	notification: 'rgb(255, 69, 58)',
}

const DefaultColors = {
	primary: 'rgb(0, 122, 255)',
	background: 'rgb(242, 242, 242)',
	card: 'rgb(255, 255, 255)',
	text: 'rgb(28, 28, 30)',
	border: 'rgb(216, 216, 216)',
	notification: 'rgb(255, 59, 48)',
}

const JellifyFonts: Fonts = {
	regular: {
		fontFamily: 'Figtree-Regular',
		fontWeight: 'normal',
	},
	medium: {
		fontFamily: 'Figtree-Medium',
		fontWeight: 'normal',
	},
	bold: {
		fontFamily: 'Figtree-Bold',
		fontWeight: 'bold',
	},
	heavy: {
		fontFamily: 'Figtree-Black',
		fontWeight: 'bold',
	},
}

function paletteToNavTheme(
	palette: (typeof PRESET_PALETTES)['haze']['dark'],
	dark: boolean,
): NavigationTheme {
	const base = dark ? DarkColors : DefaultColors
	return {
		dark,
		colors: {
			...base,
			background: palette.background,
			card: palette.background,
			border: palette.borderColor,
			primary: palette.primary,
		},
		fonts: JellifyFonts,
	}
}

/** Navigation theme for a given color preset and mode (haze_dark, ocean_light, etc.) */
export function getJellifyNavTheme(
	preset: ColorPreset,
	mode: 'light' | 'dark' | 'oled',
): NavigationTheme {
	const palette = PRESET_PALETTES[preset][mode]
	return paletteToNavTheme(palette, mode !== 'light')
}

export const JellifyDarkTheme: NavigationTheme = paletteToNavTheme(PRESET_PALETTES.haze.dark, true)

export const JellifyLightTheme: NavigationTheme = paletteToNavTheme(
	PRESET_PALETTES.haze.light,
	false,
)

export const JellifyOLEDTheme: NavigationTheme = paletteToNavTheme(PRESET_PALETTES.haze.oled, true)
