import { Settings } from 'app-hapticpresets'
import type AppSettingsStore from '../types'
import type { AppSettingsStoreSet } from '../types'

export const setReducedHaptics =
	(set: AppSettingsStoreSet): AppSettingsStore['setReducedHaptics'] =>
	(reducedHaptics) => {
		Settings.enableHaptics(!reducedHaptics)
		set({ reducedHaptics })
	}
