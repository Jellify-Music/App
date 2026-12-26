import type { DownloadedTrack } from 'nitro-ui-player'
import type { TrackExtraPayload } from '../types/JellifyTrack'

const ALBUM_ID = /"AlbumId":"([^"]+)"/

const counted = new WeakMap<DownloadedTrack[], Record<string, number>>()

/**
 * How many tracks of each album are downloaded, by album ID. The ID is picked out of the stored
 * JSON rather than parsing all of it, and the answer is kept for every row that asks.
 */
export function countDownloadedByAlbum(downloads: DownloadedTrack[]): Record<string, number> {
	let counts = counted.get(downloads)
	if (counts) return counts

	counts = {}
	for (const download of downloads) {
		const extra = download.originalTrack.extraPayload as TrackExtraPayload | undefined
		const albumId = extra?.item ? ALBUM_ID.exec(extra.item)?.[1] : undefined
		if (albumId) counts[albumId] = (counts[albumId] ?? 0) + 1
	}
	counted.set(downloads, counts)
	return counts
}
