import type { ThemeKey as DorishaThemeKey, ThemeValues as DorishaThemeValues } from 'dorisha/config'
import dorisha, { interactionStates } from '../dorisha'
import type { Appearance, ColorPreset, ColorPresetPalette, DisplayMode } from '../types/theme'

export type ThemeName = `${ColorPreset}_${DisplayMode}`

export const DEFAULT_THEME_NAME: ThemeName = dorisha.defaultThemeName

export const resolveDisplayMode = (
	theme: Appearance,
	systemScheme: 'light' | 'dark' | null | undefined,
): DisplayMode => dorisha.resolveDisplayMode(theme, systemScheme)

export const resolveThemeName = (
	theme: Appearance,
	colorPreset: ColorPreset,
	systemScheme: 'light' | 'dark' | null | undefined,
): ThemeName => dorisha.resolveThemeName(theme, colorPreset, systemScheme)

export function withInteractionStates(palette: ColorPresetPalette) {
	return { ...palette, ...interactionStates(palette) }
}

export type ThemeValues = DorishaThemeValues

export type ThemeKey = DorishaThemeKey

export const themes = dorisha.themes

export const themeKeys = dorisha.themeKeys

export const isThemeKey = dorisha.isThemeKey
