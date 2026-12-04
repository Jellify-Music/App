import type { Appearance, ColorPreset } from '../types/theme'

export interface ThemeSettingsSource {
	useThemeSetting: () => readonly [Appearance, ...unknown[]]
	useColorPresetSetting: () => readonly [ColorPreset, ...unknown[]]
}

const defaultSource: ThemeSettingsSource = {
	useThemeSetting: () => ['system'],
	useColorPresetSetting: () => ['haze'],
}

let source: ThemeSettingsSource = defaultSource

export function setThemeSettingsSource(next: ThemeSettingsSource): void {
	source = next
}

export const useThemeSetting: ThemeSettingsSource['useThemeSetting'] = () =>
	source.useThemeSetting()

export const useColorPresetSetting: ThemeSettingsSource['useColorPresetSetting'] = () =>
	source.useColorPresetSetting()
