import type React from 'react'
import type { TrackItem } from 'nitro-ui-player'

export type JellifyDownload = TrackItem & {
	savedAt: string
	isAutoDownloaded: boolean
	fileSizeBytes?: number
	artworkSizeBytes?: number
	playCount?: number
	lastPlayedAt?: string

	/**
	 * Path to the downloaded file
	 *
	 * This can be undefined as it wasn't being
	 * stored originally - so this preverves
	 * backwards compatibility
	 */
	path: string | undefined
}

export type JellifyDownloadProgress = {
	[url: string]: {
		progress: number
		name: string
		songName: string
	}
}
export type JellifyDownloadProgressState = React.Dispatch<
	React.SetStateAction<JellifyDownloadProgress>
>
