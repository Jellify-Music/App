import type { StateCreator } from 'zustand'
import type { ColorPreset, Appearance } from '../../../types/theme'
import type { FontFamily } from '../../../configs/styling/fonts'
import type { LanguageSetting } from '../../../i18n/languages'

type AppSettingsStoreMutators = [['zustand/devtools', never], ['zustand/persist', unknown]]

type AppSettingsStoreCreator = StateCreator<AppSettingsStore, AppSettingsStoreMutators>

export type AppSettingsStoreSet = Parameters<AppSettingsStoreCreator>[0]

type AppSettingsStore = {
	sendMetrics: boolean
	setSendMetrics: (sendMetrics: boolean) => void

	hideRunTimes: boolean
	setHideRunTimes: (hideRunTimes: boolean) => void

	reducedHaptics: boolean

	/**
	 * Sets the system setting for reduced haptics.
	 *
	 * Calls {@link Settings.enableHaptics} to enable / disable
	 * haptics in `react-native-pulsar`
	 *
	 * @param reducedHaptics Whether haptics should be reduced
	 */
	setReducedHaptics: (reducedHaptics: boolean) => void

	theme: Appearance
	setTheme: (theme: Appearance) => void

	/**
	 * Hides the triangular indicators on the corners of albums and playlists on the
	 * Home and Discover screens
	 */
	hideItemIndicators: boolean
	setHideItemIndicators: (hideItemIndicators: boolean) => void

	colorPreset: ColorPreset
	setColorPreset: (colorPreset: ColorPreset) => void

	fontFamily: FontFamily
	setFontFamily: (fontFamily: FontFamily) => void

	/** The language Jellify is shown in, or `system` to follow the device */
	language: LanguageSetting
	setLanguage: (language: LanguageSetting) => void
}

export type { AppSettingsStore as default }
