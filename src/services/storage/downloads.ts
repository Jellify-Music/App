import { type DownloadedTrack, DownloadManager } from 'nitro-ui-player'
import { getSdCardDirectorySync } from 'app-deviceinfo'
import { queryClient } from '../../api/client'
import ALL_DOWNLOADS_KEY from '../../hooks/downloads/keys'
import { MAX_CONCURRENT_DOWNLOADS } from '../../configs/networking/download.config'
import { MAX_RETRY_ATTEMPTS } from '../../configs/querying/index.config'
import { useUsageSettingsStore } from '../../stores/settings/usage'

export const hasSdCard = (): boolean => Boolean(getSdCardDirectorySync())

/**
 * Applies the download settings to the player. The SD card's path differs per card and a card can
 * come and go, so this runs before each download; without a card, downloads go to the device.
 */
export function applyDownloadSettings() {
	const sdCard =
		useUsageSettingsStore.getState().downloadLocation === 'sd-card'
			? getSdCardDirectorySync()
			: undefined

	DownloadManager.configure({
		maxConcurrentDownloads: MAX_CONCURRENT_DOWNLOADS,
		autoRetry: true,
		maxRetryAttempts: MAX_RETRY_ATTEMPTS,
		backgroundDownloadsEnabled: true,
		downloadArtwork: true,
		wifiOnlyDownloads: false,
		storageLocation: 'private',
		customDownloadPath: sdCard ? `${sdCard}/Music` : null,
	})
}

export function configureDownloadManager() {
	applyDownloadSettings()

	DownloadManager.onDownloadComplete((download) => {
		queryClient.setQueryData(ALL_DOWNLOADS_KEY, (oldData: DownloadedTrack[] | undefined) => {
			if (!oldData) return [download]
			return [...oldData, download]
		})
	})
}
