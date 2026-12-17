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

/** Values every theme adds to its palette, for focus and shadow states. */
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
