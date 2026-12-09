import { PRESET_PALETTES } from '../configs/styling/themes'
import type { Appearance, ColorPreset, ColorPresetPalette, DisplayMode } from '../types/theme'

export type ThemeName = `${ColorPreset}_${DisplayMode}`

export const DEFAULT_THEME_NAME: ThemeName = 'haze_dark'

export function resolveDisplayMode(
	theme: Appearance,
	systemScheme: 'light' | 'dark' | null | undefined,
): DisplayMode {
	if (theme === 'system') return systemScheme === 'dark' ? 'dark' : 'light'
	return theme
}

export function resolveThemeName(
	theme: Appearance,
	colorPreset: ColorPreset,
	systemScheme: 'light' | 'dark' | null | undefined,
): ThemeName {
	return `${colorPreset}_${resolveDisplayMode(theme, systemScheme)}`
}

export function withInteractionStates(palette: ColorPresetPalette) {
	return {
		...palette,
		'border-color': palette.borderColor,
		'border-color-hover': palette.primary,
		'border-color-press': palette.primary,
		'border-color-focus': palette.primary,
		'background-hover': palette.background75,
		'background-press': palette.background,
		'background-focus': palette.background75,
		'color-hover': palette.color,
		'color-press': palette.color,
		'color-focus': palette.color,
		'outline-color': palette.primary,
		'placeholder-color': palette.neutral,
		'shadow-color': palette.translucent,
	}
}

export type ThemeValues = ReturnType<typeof withInteractionStates>

export type ThemeKey = keyof ThemeValues

export const themes = {} as Record<ThemeName, ThemeValues>

for (const preset of Object.keys(PRESET_PALETTES) as ColorPreset[]) {
	for (const mode of ['light', 'dark', 'oled'] as DisplayMode[]) {
		themes[`${preset}_${mode}`] = withInteractionStates(PRESET_PALETTES[preset][mode])
	}
}

export const themeKeys = Object.keys(themes[DEFAULT_THEME_NAME]) as ThemeKey[]

export function isThemeKey(key: string): key is ThemeKey {
	return key in themes[DEFAULT_THEME_NAME]
}

export function themeCSSVariables(values: ThemeValues): Record<`--color-${ThemeKey}`, string> {
	return Object.fromEntries(
		Object.entries(values).map(([key, value]) => [`--color-${key}`, value]),
	) as Record<`--color-${ThemeKey}`, string>
}

/** Uniwind's built-in `light` and `dark` themes, used while it follows the system scheme. */
export const uniwindThemes: Record<ThemeName | 'light' | 'dark', ThemeValues> = {
	...themes,
	light: themes.haze_light,
	dark: themes.haze_dark,
}
