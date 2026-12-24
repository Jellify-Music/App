import resolveTrackUrls from '../../../utils/fetching/track-media-info'
import { mapDtosToTracks } from '../../../utils/mapping/item-to-track'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { DownloadManager } from 'nitro-ui-player'
import { applyDownloadSettings } from '../../../services/storage/downloads'
import { ensureDownloadedTracks } from '../utils'

export async function downloadItems(items: BaseItemDto[]) {
	const downloadedTracks = await ensureDownloadedTracks()
	const downloadedTrackIds = downloadedTracks.map((t) => t.trackId)
	const itemsToDownload = items.filter((item) => !downloadedTrackIds.includes(item.Id!))

	const tracks = mapDtosToTracks(itemsToDownload, [])

	const resolvedTracks = await resolveTrackUrls(tracks, 'download')

	applyDownloadSettings()
	await Promise.all(resolvedTracks.map((track) => DownloadManager.downloadTrack(track)))
}
