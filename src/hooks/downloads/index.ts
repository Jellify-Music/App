import { useQuery } from '@tanstack/react-query'
import type { DownloadedTrack } from 'nitro-ui-player'
import ALL_DOWNLOADS_QUERY from './queries'

const useDownloads = () => useQuery(ALL_DOWNLOADS_QUERY)

const selectDownloadedIds = (downloads: DownloadedTrack[]): Set<string> =>
	new Set(downloads.map((d) => d.originalTrack.id))

const DOWNLOADED_IDS_QUERY = {
	...ALL_DOWNLOADS_QUERY,
	select: selectDownloadedIds,
}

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

export default useDownloads
