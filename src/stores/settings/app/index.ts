import { create } from 'zustand'
import { createJSONStorage, devtools, persist } from 'zustand/middleware'
import { mmkvStateStorage } from '../../../constants/storage'

type AppSettingsStore = {
	sendMetrics: boolean
	setSendMetrics: (sendMetrics: boolean) => void
}

export const useAppSettingsStore = create<AppSettingsStore>()(
	devtools(
		persist(
			(set): AppSettingsStore => ({
				sendMetrics: false,
				setSendMetrics: (sendMetrics: boolean) => set({ sendMetrics }),
			}),
			{
				name: 'app-settings-storage',
				storage: createJSONStorage(() => mmkvStateStorage),
				version: 1,
			},
		),
	),
)
