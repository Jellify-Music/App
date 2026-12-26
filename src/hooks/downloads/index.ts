import { useQuery } from '@tanstack/react-query'
import type { DownloadedTrack } from 'nitro-ui-player'
import ALL_DOWNLOADS_QUERY from './queries'
import type { TrackExtraPayload } from '../../types/JellifyTrack'

const useDownloads = () => useQuery(ALL_DOWNLOADS_QUERY)

const selectDownloadedIds = (downloads: DownloadedTrack[]): Set<string> =>
	new Set(downloads.map((d) => d.originalTrack.id))

const DOWNLOADED_IDS_QUERY = {
	...ALL_DOWNLOADS_QUERY,
	select: selectDownloadedIds,
}

/** The IDs of every downloaded track. */
export const useDownloadedIds = (): Set<string> | undefined => useQuery(DOWNLOADED_IDS_QUERY).data

/**
 * Returns true if the given track id is currently downloaded. O(1) per call.
 */
export const useIsDownloaded = (trackId: string | null | undefined): boolean => {
	const { data: downloadedIds } = useQuery(DOWNLOADED_IDS_QUERY)

	if (!trackId) return false
	return downloadedIds?.has(trackId) ?? false
}

export const useAreAllDownloaded = (trackIds: (string | null | undefined)[]): boolean => {
	const { data: downloadedIds } = useQuery(DOWNLOADED_IDS_QUERY)

	return trackIds.every((id) => (id ? (downloadedIds?.has(id) ?? false) : false))
}

/** Whether any downloaded track is by the artist, without needing the artist's track list. */
export const useHasDownloadsByArtist = (artistId: string): boolean => {
	const { data } = useQuery({
		...ALL_DOWNLOADS_QUERY,
		// Searching the stored JSON avoids parsing every downloaded track
		select: (downloads: DownloadedTrack[]) =>
			downloads.some((download) =>
				(
					download.originalTrack.extraPayload as TrackExtraPayload | undefined
				)?.item?.includes(artistId),
			),
	})

	return data ?? false
}

export default useDownloads
