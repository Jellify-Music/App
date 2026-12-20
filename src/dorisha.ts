import { relativeLuminance, withAlpha } from 'dorisha/color'
import { defineFontFamily, defineDorisha } from 'dorisha/config'
import alloMetrics from '../assets/fonts/Allo-Regular.otf?dorisha-metrics'
import figtreeMetrics from '../assets/fonts/Figtree-Regular.otf?dorisha-metrics'
import {
	alloFace,
	DEFAULT_FONT_FAMILY,
	DEFAULT_FONT_WEIGHT,
	figtreeFace,
} from './configs/styling/fonts'
import { DISPLAY_MODES, PRESET_PALETTES } from './configs/styling/themes'
import { useAppSettingsStore } from './stores/settings/app'
import type { ColorPresetPalette } from './types/theme'

/**
 * Values every theme adds to its palette, for focus and shadow states.
 *
 * Shadows start from whichever of the background and text colour has the lower WCAG relative luminance: the
 * background in dark and OLED modes, the text in light mode. A shadow drawn in a light colour would read as a glow,
 * and using the palette's own colour tints the shadow to match the theme. `shadowColor` is that colour at 75% alpha,
 * and `shadowColorSoft` at 25%.
 *
 * @see {@link https://anultravioletaurora.github.io/Dorisha/guides/colors/ | Dorisha's Colours guide}, for the colour
 * helpers and the maths behind them.
 * @see {@link https://www.w3.org/TR/WCAG21/#dfn-relative-luminance | WCAG 2.1: relative luminance}
 */
export const interactionStates = (palette: ColorPresetPalette) => {
	// The background in dark and OLED modes, the text colour in light mode, so shadows stay dark
	const shadowBase =
		relativeLuminance(palette.background) <= relativeLuminance(palette.color)
			? palette.background
			: palette.color
	return {
		backgroundFocus: palette.background75,
		shadowColor: withAlpha(shadowBase, 0.75),
		shadowColorSoft: withAlpha(shadowBase, 0.25),
	}
}

const dorisha = defineDorisha({
	palettes: PRESET_PALETTES,
	modes: DISPLAY_MODES,
	derive: interactionStates,
	fonts: {
		families: {
			allo: defineFontFamily(alloFace, alloMetrics),
			figtree: defineFontFamily(figtreeFace, figtreeMetrics),
		},
		default: DEFAULT_FONT_FAMILY,
		defaultWeight: DEFAULT_FONT_WEIGHT,
		boldText: 'ignore',
	},
	materials: (theme) => ({
		accent: {
			glass: { effect: 'regular', tint: theme.primary },
			solid: { background: theme.primary },
		},
		backdrop: {
			glass: { effect: 'regular' },
			solid: {},
		},
		// Buttons draw their own solid background, so this material only adds the glass
		button: {
			glass: { effect: 'regular', interactive: true },
			solid: {},
		},
	}),
	initial: { palette: 'haze', appearance: 'system' },
	settings: {
		get: () => {
			const { theme, colorPreset, fontFamily } = useAppSettingsStore.getState()
			return { palette: colorPreset, appearance: theme, font: fontFamily }
		},
		subscribe: (listener) => useAppSettingsStore.subscribe(listener),
	},
})

export default dorisha

declare module 'dorisha/config' {
	interface Register {
		dorisha: typeof dorisha
	}
}

type AppThemes = typeof dorisha.themes

declare module 'unistyles' {
	export interface UnistylesThemes extends AppThemes {}
}
