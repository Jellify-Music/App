import type { DownloadedTrack } from 'nitro-ui-player'
import { getSdCardDirectorySync } from 'app-deviceinfo'
import type { DownloadLocation } from '../../stores/settings/usage'

/** The folder downloads are saved to on the SD card; undefined without a card. */
export function getSdCardMusicDirectory(): string | undefined {
	const sdCard = getSdCardDirectorySync()
	return sdCard ? `${sdCard}/Music` : undefined
}

export const hasSdCard = (): boolean => Boolean(getSdCardMusicDirectory())

/** The downloads that aren't at `location` yet. */
export function downloadsToMove(
	downloads: DownloadedTrack[],
	location: DownloadLocation,
): DownloadedTrack[] {
	const directory = getSdCardMusicDirectory()
	if (!directory) return []

	return downloads.filter(
		(download) => download.localPath.startsWith(`${directory}/`) !== (location === 'sd-card'),
	)
}

export const totalSize = (downloads: DownloadedTrack[]): number =>
	downloads.reduce((total, download) => total + (download.fileSize ?? 0), 0)
