import { updateQueueTracks } from '../../../stores/player/queue'
import resolveTrackUrls from '../../../utils/fetching/track-media-info'
import { type TrackItem, TrackPlayer } from 'nitro-ui-player'

/**
 * A position to return to once a track's URL arrives. Seeking a track the player
 * has no URL for yet does nothing, so a restored position waits here instead.
 */
let pendingResume: { trackId: string; position: number } | undefined

export function resumeOnceResolved(trackId: string, position: number) {
	pendingResume = { trackId, position }
}

export function clearPendingResume() {
	pendingResume = undefined
}

/**
 * Core URL-resolution logic. Fetches fresh playback info for each track,
 * builds updated track objects, calls TrackPlayer.updateTracks and syncs
 * the JS queue store. Has no guards — callers are responsible for gating.
 */
export async function updateTrackMediaInfo(
	tracks: TrackItem[],
	signal?: AbortSignal,
): Promise<void> {
	const updatedTracks = await resolveTrackUrls(tracks, 'stream', signal)

	if (signal?.aborted) return

	await TrackPlayer.updateTracks(updatedTracks)

	updateQueueTracks(updatedTracks)

	await applyPendingResume(updatedTracks)
}

async function applyPendingResume(updatedTracks: TrackItem[]) {
	const resume = pendingResume
	if (!resume || !updatedTracks.some((t) => t.id === resume.trackId && t.url)) return

	pendingResume = undefined

	// The user may have moved on while the URL was loading
	const { currentTrack } = await TrackPlayer.getState()
	if (currentTrack?.id === resume.trackId) await TrackPlayer.seek(resume.position)
}
