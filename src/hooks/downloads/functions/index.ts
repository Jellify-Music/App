import resolveTrackUrls from '../../../utils/fetching/track-media-info'
import { mapDtosToTracks } from '../../../utils/mapping/item-to-track'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { DownloadManager } from 'nitro-ui-player'
import { chunk } from '../../../utils/arrays'
import { ensureDownloadedTracks } from '../utils'
import {
	enqueueTracks,
	failTracks,
	isQueued,
	isQueuedBy,
	markHandedOver,
	releaseTracks,
} from '../queue'

/**
 * How many tracks to look up and hand to the downloader at a time. Each needs its playback info
 * first, and asking for hundreds at once would swamp the server.
 */
export const DOWNLOAD_BATCH_SIZE = 25

/**
 * Downloads the tracks that aren't downloaded or on their way already. They show as queued at
 * once, and `cancelDownloads` stops them at any point.
 *
 * @param group Names what they were asked for as part of, to find them again
 */
export async function downloadItems(items: BaseItemDto[], group?: string) {
	const downloaded = new Set((await ensureDownloadedTracks()).map((t) => t.trackId))
	const active = new Set(DownloadManager.getActiveDownloads().map((task) => task.trackId))

	const wanted = [...new Map(items.map((item) => [item.Id!, item])).values()].filter(
		(item) => !downloaded.has(item.Id!) && !active.has(item.Id!) && !isQueued(item.Id!),
	)
	if (wanted.length === 0) return

	const job = enqueueTracks(wanted, group)

	try {
		for (const batch of chunk(wanted, DOWNLOAD_BATCH_SIZE)) {
			const stillWanted = batch.filter((item) => isQueuedBy(item.Id!, job))
			if (stillWanted.length === 0) continue

			const resolved = (
				await resolveTrackUrls(mapDtosToTracks(stillWanted, []), 'download')
			).filter((track) => isQueuedBy(track.id, job))

			// Without playback info there's no URL to download from
			failTracks(resolved.filter((track) => !track.url).map((track) => track.id))

			const handedOver = new Map<string, string>()
			const failed: string[] = []
			await Promise.all(
				resolved
					.filter((track) => track.url)
					.map(async (track) => {
						try {
							const downloadId = await DownloadManager.downloadTrack(track)
							if (isQueuedBy(track.id, job)) handedOver.set(track.id, downloadId)
							// Stopped while it was being handed over
							else await DownloadManager.cancelDownload(downloadId)
						} catch {
							failed.push(track.id)
						}
					}),
			)
			markHandedOver(handedOver)
			failTracks(failed)
		}
	} catch (error) {
		// Forget what never reached the downloader
		releaseTracks(wanted.filter((item) => isQueuedBy(item.Id!, job)).map((item) => item.Id!))
		throw error
	}
}
