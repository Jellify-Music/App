import { getUserDataApi } from '@jellyfin/sdk/lib/utils/api/user-data-api'
import { MMKV } from 'nitro-mmkv'
import { usePlayerQueueStore } from '../../../../stores/player/queue'
import { getApi } from '../../../../stores/auth/utils'
import { captureError } from '../../../../utils/logging'
import LoggingContext from '../../../../utils/logging/enums'

/**
 * Keeps a favorite made on the playing track from being undone by playback reports (#1781).
 *
 * Jellyfin keeps the now-playing item's user data as it was when playback started, and every start,
 * progress and stopped report for that item saves it again, so the next report after favoriting the
 * playing track (at most 15 seconds later, or the start the app reports on launch) clears the
 * favorite. Changes made on the playing track are held here, in storage so they outlive the app, and
 * sent again after each report until a stopped report ends the item's playback: the next start
 * reads the user data afresh.
 */

/** Held favorites by item ID, apart from the app's storage so a held favorite is easy to find and drop. */
const heldFavorites = new MMKV({ id: 'held-favorites' })

/** Drops every held favorite, so none is sent again for the next account to sign in. */
export function clearHeldFavorites(): void {
	heldFavorites.clearAll()
}

/** Holds a favorite change on the playing track, so the reports for it don't undo it. */
export function holdFavoriteIfPlaying(itemId: string, isFavorite: boolean): void {
	const { queue, currentIndex } = usePlayerQueueStore.getState()

	if (currentIndex === undefined || queue[currentIndex]?.id !== itemId) return

	heldFavorites.set(itemId, isFavorite)
}

/**
 * Sends a held favorite again after a playback report for the item, which saved Jellyfin's stale
 * copy of it. `ended` is for the stopped report, after which the favorite is no longer held.
 */
export async function restoreHeldFavorite(itemId: string, ended = false): Promise<void> {
	const isFavorite = heldFavorites.getBoolean(itemId)

	if (isFavorite === undefined) return

	if (ended) heldFavorites.remove(itemId)

	const api = getApi()

	if (!api) return

	try {
		if (isFavorite) await getUserDataApi(api).markFavoriteItem({ itemId })
		else await getUserDataApi(api).unmarkFavoriteItem({ itemId })
	} catch (error) {
		captureError(error, LoggingContext.Favorites, 'Failed to restore a held favorite')
	}
}
