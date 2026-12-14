import type { ThemeKey as DorishaThemeKey, ThemeValues as DorishaThemeValues } from 'dorisha/config'
import dorisha from '../dorisha'
import type { ColorPreset, DisplayMode } from '../types/theme'

export type ThemeName = `${ColorPreset}_${DisplayMode}`

export type ThemeValues = DorishaThemeValues

export type ThemeKey = DorishaThemeKey

export const themes = dorisha.themes

export const isThemeKey = dorisha.isThemeKey
