import { StyleSheet } from 'unistyles'
import { DEFAULT_THEME_NAME, themes, type ThemeName, type ThemeValues } from './resolve'

type AppThemes = Record<ThemeName, ThemeValues>

declare module 'unistyles' {
	export interface UnistylesThemes extends AppThemes {}
}

StyleSheet.configure({
	themes,
	settings: { initialTheme: DEFAULT_THEME_NAME },
})
