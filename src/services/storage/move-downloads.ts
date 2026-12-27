import { DownloadManager, TrackPlayer } from 'nitro-ui-player'
import { copyDownload, getFreeSpaceSync, removeLeftoverCopies } from 'app-downloadstorage'
import { queryClient } from '../../api/client'
import ALL_DOWNLOADS_KEY from '../../hooks/downloads/keys'
import useDownloadMoveStore from '../../stores/downloads/move'
import { type DownloadLocation, useUsageSettingsStore } from '../../stores/settings/usage'
import { applyDownloadSettings } from './downloads'
import { downloadsToMove, getSdCardMusicDirectory, totalSize } from './location'

/** Room left over on the destination, so a move never fills a volume to the last byte. */
export const MOVE_SPACE_MARGIN = 50 * 1024 * 1024

export type SaveLocationResult =
	| { status: 'saved' }
	/** Refused before anything changed. */
	| { status: 'no-card' | 'downloads-active' }
	| { status: 'no-space'; needed: number; free: number }
	/** Stopped partway; the tracks not counted in `moved` are still where they were. */
	| { status: 'failed'; moved: number; total: number }

/**
 * Makes `location` the place new downloads are saved, and moves the existing ones there when asked.
 */
export async function saveDownloadLocation(
	location: DownloadLocation,
	moveExisting: boolean,
): Promise<SaveLocationResult> {
	const sdCard = getSdCardMusicDirectory()
	if (!sdCard) return { status: 'no-card' }

	const tracks = moveExisting
		? downloadsToMove(await DownloadManager.getAllDownloadedTracks(), location)
		: []
	const directory = location === 'sd-card' ? sdCard : undefined

	if (tracks.length) {
		// A download in progress would still finish in the old place
		if (DownloadManager.getActiveDownloads().length) return { status: 'downloads-active' }

		const needed = totalSize(tracks) + MOVE_SPACE_MARGIN
		const free = getFreeSpaceSync(directory)
		if (needed > free) return { status: 'no-space', needed, free }
	}

	useUsageSettingsStore.getState().setDownloadLocation(location)
	applyDownloadSettings()

	if (!tracks.length) return { status: 'saved' }

	let moved = 0
	useDownloadMoveStore.setState({ progress: { done: moved, total: tracks.length } })
	try {
		for (const { trackId } of tracks) {
			await copyDownload(trackId, directory)
			useDownloadMoveStore.setState({ progress: { done: ++moved, total: tracks.length } })
		}
	} catch (error) {
		console.warn('Could not move downloads', error)
	}

	try {
		// The player has to drop the old paths before the originals are deleted
		await refreshQueue(new Set(tracks.slice(0, moved).map((track) => track.trackId)))
		await removeOldCopies()
	} catch (error) {
		// The originals stay until the next clean-up
		console.warn('Could not delete the moved originals', error)
	} finally {
		await queryClient.invalidateQueries({ queryKey: ALL_DOWNLOADS_KEY })
		useDownloadMoveStore.setState({ progress: undefined })
	}

	return moved === tracks.length
		? { status: 'saved' }
		: { status: 'failed', moved, total: tracks.length }
}

/**
 * Has the player rebuild its upcoming items, which hold the paths of when they were queued. It
 * only does so for tracks with a URL, so a moved track without one gets its new path.
 */
async function refreshQueue(movedIds: Set<string>) {
	const queue = await TrackPlayer.getActualQueue()

	const tracks = await Promise.all(
		queue
			.filter((track) => movedIds.has(track.id))
			.map(async (track) => {
				if (track.url) return track
				const path = await DownloadManager.getLocalPath(track.id)
				return path ? { ...track, url: `file://${path}` } : track
			}),
	)

	if (tracks.length) await TrackPlayer.updateTracks(tracks)
}

/**
 * Deletes what moves have left behind, including one cut short by the app closing. The playing
 * track keeps its old file, which the player may still be reading.
 */
export async function removeOldCopies() {
	const sdCard = getSdCardMusicDirectory()
	if (!sdCard) return

	const { currentTrack } = await TrackPlayer.getState()
	await removeLeftoverCopies(sdCard, currentTrack?.id)
}
