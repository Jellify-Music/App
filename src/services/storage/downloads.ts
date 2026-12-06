import { type DownloadedTrack, DownloadManager } from 'nitro-ui-player'
import { queryClient } from '../../api/client'
import ALL_DOWNLOADS_KEY from '../../hooks/downloads/keys'
import { MAX_CONCURRENT_DOWNLOADS } from '../../configs/networking/download.config'
import { MAX_RETRY_ATTEMPTS } from '../../configs/querying/index.config'

export function configureDownloadManager() {
	DownloadManager.configure({
		maxConcurrentDownloads: MAX_CONCURRENT_DOWNLOADS,
		autoRetry: true,
		maxRetryAttempts: MAX_RETRY_ATTEMPTS,
		backgroundDownloadsEnabled: true,
		downloadArtwork: true,
		wifiOnlyDownloads: false,
		storageLocation: 'private',
	})

	DownloadManager.onDownloadComplete((download) => {
		queryClient.setQueryData(ALL_DOWNLOADS_KEY, (oldData: DownloadedTrack[] | undefined) => {
			if (!oldData) return [download]
			return [...oldData, download]
		})
	})
}
