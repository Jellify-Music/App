import { getUserDataApi } from '@jellyfin/sdk/lib/utils/api'
import { storage } from '../../../../constants/storage'
import { MMKVStorageKeys } from '../../../../enums/mmkv-storage-keys'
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

type Held = Record<string, boolean>

function read(): Held {
	try {
		return JSON.parse(storage.getString(MMKVStorageKeys.HeldFavorites) ?? '{}') as Held
	} catch {
		return {}
	}
}

function write(held: Held): void {
	if (Object.keys(held).length === 0) storage.remove(MMKVStorageKeys.HeldFavorites)
	else storage.set(MMKVStorageKeys.HeldFavorites, JSON.stringify(held))
}

/** Holds a favorite change on the playing track, so the reports for it don't undo it. */
export function holdFavoriteIfPlaying(itemId: string, isFavorite: boolean): void {
	const { queue, currentIndex } = usePlayerQueueStore.getState()

	if (currentIndex === undefined || queue[currentIndex]?.id !== itemId) return

	write({ ...read(), [itemId]: isFavorite })
}

/**
 * Sends a held favorite again after a playback report for the item, which saved Jellyfin's stale
 * copy of it. `ended` is for the stopped report, after which the favorite is no longer held.
 */
export async function restoreHeldFavorite(itemId: string, ended = false): Promise<void> {
	const isFavorite = read()[itemId]

	if (isFavorite === undefined) return

	if (ended) {
		const { [itemId]: _, ...rest } = read()
		write(rest)
	}

	const api = getApi()

	if (!api) return

	try {
		if (isFavorite) await getUserDataApi(api).markFavoriteItem({ itemId })
		else await getUserDataApi(api).unmarkFavoriteItem({ itemId })
	} catch (error) {
		captureError(error, LoggingContext.Favorites, 'Failed to restore a held favorite')
	}
}
