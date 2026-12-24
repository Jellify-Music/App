import { create } from 'zustand'
import { createJSONStorage, devtools, persist } from 'zustand/middleware'
import { mmkvStateStorage } from '../../constants/storage'
import { StreamingQuality, type DownloadQuality } from '../../enums/audio-quality'
import { useDownloadingDeviceProfileStore } from '../profile'
import { getDeviceProfile } from '../../utils/audio/device-profiles'

/** `sd-card` applies only while a card is in the device (Android). */
export type DownloadLocation = 'device' | 'sd-card'

type UsageSettingsStore = {
	downloadQuality: DownloadQuality
	setDownloadQuality: (downloadQuality: DownloadQuality) => void

	autoDownload: boolean
	setAutoDownload: (autoDownload: boolean) => void

	downloadLocation: DownloadLocation
	setDownloadLocation: (downloadLocation: DownloadLocation) => void
}

export const useUsageSettingsStore = create<UsageSettingsStore>()(
	devtools(
		persist(
			(set) => ({
				downloadQuality: StreamingQuality.Original,
				setDownloadQuality: (downloadQuality: DownloadQuality) => {
					set({ downloadQuality })
					useDownloadingDeviceProfileStore
						.getState()
						.setDeviceProfile(getDeviceProfile(downloadQuality, 'download'))
				},

				autoDownload: false,
				setAutoDownload: (autoDownload) => set({ autoDownload }),

				downloadLocation: 'device',
				setDownloadLocation: (downloadLocation) => set({ downloadLocation }),
			}),
			{
				name: 'usage-settings-storage',
				storage: createJSONStorage(() => mmkvStateStorage),
			},
		),
	),
)

export const useAutoDownload: () => [boolean, (autoDownload: boolean) => void] = () => {
	const autoDownload = useUsageSettingsStore((state) => state.autoDownload)

	const setAutoDownload = useUsageSettingsStore((state) => state.setAutoDownload)

	return [autoDownload, setAutoDownload]
}

export const useDownloadQuality: () => [
	DownloadQuality,
	(downloadQuality: DownloadQuality) => void,
] = () => {
	const downloadQuality = useUsageSettingsStore((state) => state.downloadQuality)
	const setDownloadQuality = useUsageSettingsStore((state) => state.setDownloadQuality)

	return [downloadQuality, setDownloadQuality]
}

export const useDownloadLocation: () => [
	DownloadLocation,
	(downloadLocation: DownloadLocation) => void,
] = () => {
	const downloadLocation = useUsageSettingsStore((state) => state.downloadLocation)
	const setDownloadLocation = useUsageSettingsStore((state) => state.setDownloadLocation)

	return [downloadLocation, setDownloadLocation]
}
