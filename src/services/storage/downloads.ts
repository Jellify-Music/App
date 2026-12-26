import { type DownloadedTrack, DownloadManager } from 'nitro-ui-player'
import { queryClient } from '../../api/client'
import ALL_DOWNLOADS_KEY from '../../hooks/downloads/keys'
import { failTracks, releaseTracks } from '../../hooks/downloads/queue'
import { useDownloadQueueStore } from '../../stores/downloads-queue'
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

	DownloadManager.onDownloadStateChange((downloadId, trackId, state) => {
		if (state !== 'failed' && state !== 'cancelled') return
		if (useDownloadQueueStore.getState().tracks[trackId]?.downloadId !== downloadId) return
		if (state === 'failed') failTracks([trackId])
		else releaseTracks([trackId])
	})

	DownloadManager.onDownloadComplete((download) => {
		queryClient.setQueryData(ALL_DOWNLOADS_KEY, (oldData: DownloadedTrack[] | undefined) => {
			if (!oldData) return [download]
			return [...oldData, download]
		})
		// After the cache has it, so that it never looks neither queued nor downloaded
		releaseTracks([download.trackId])
	})
}
