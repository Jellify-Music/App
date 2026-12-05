import type { TrackItem, TrackPlayer } from 'nitro-ui-player'
import { updateTrackMediaInfo } from './track-media-info'

/**
 * An event handler for the {@link TrackPlayer.onTracksNeedUpdate} event.
 * This is called by the player when it determines that one or more tracks
 * in the queue need updated media info (e.g. empty URLs).
 *
 * The player provides the list of tracks that need updating, and this handler
 * fetches fresh media info for those tracks and updates the player and queue
 * store accordingly.
 *
 * @param tracks The {@link TrackItem}s that need URLs
 * @param lookahead The number of tracks ahead for which the player is requesting updated info.
 */
export async function onTracksNeedUpdate(tracks: TrackItem[], lookahead: number) {
	if (tracks.length === 0) return

	console.debug(
		`[Player Event] onTracksNeedUpdate triggered for ${tracks.length} track(s). Updating media info...`,
	)

	const tracksToUpdate = lookahead > 0 ? tracks.slice(0, lookahead) : tracks

	console.debug(`[Player Event] Updating media info for track lookahead ${tracksToUpdate.length}`)

	await updateTrackMediaInfo(tracksToUpdate)
}
