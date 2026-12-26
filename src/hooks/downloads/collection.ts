import { useEffect } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { Alert } from 'app-alert'
import { useTranslation } from 'react-i18next'
import { useDownloadedIds } from '.'
import { downloadItems } from './functions'
import { useDeleteDownloads } from './mutations'
import { cancelDownloads, reconcileDownloadQueue } from './queue'
import { ensureDownloadedTracks } from './utils'
import { useDownloadQueueStore } from '../../stores/downloads-queue'
import { useDownloadingProgress } from '../../providers/DownloadProgress'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'

/** Past this many tracks, downloading or removing asks first. */
export const CONFIRM_ABOVE = 100

export type CollectionDownloadState = 'loading' | 'empty' | 'ready' | 'downloading' | 'downloaded'

export interface CollectionDownloadOptions {
	/** Keeps track of the download when the tracks themselves haven't been fetched again. */
	group?: string
	/** Ask before removing, however few tracks there are. */
	alwaysConfirmRemoval?: boolean
}

/**
 * Downloading a set of tracks that belong together: how far along it is, and starting, stopping
 * and removing it.
 *
 * @param tracks The tracks, once they are known
 */
export function useCollectionDownload(
	tracks: BaseItemDto[] | undefined,
	{ group, alwaysConfirmRemoval }: CollectionDownloadOptions = {},
) {
	const { t } = useTranslation()

	const downloadedIds = useDownloadedIds()
	const queue = useDownloadQueueStore((state) => state.tracks)

	const { mutate: removeDownloads, isPending: removing } = useDeleteDownloads()

	useEffect(reconcileDownloadQueue, [])

	const trackIds = tracks?.map(({ Id }) => Id!) ?? []

	const queuedIds = [
		...new Set([
			...trackIds.filter((id) => queue[id]),
			...(group ? Object.keys(queue).filter((id) => queue[id]!.group === group) : []),
		]),
	]

	const running = useDownloadingProgress(queuedIds)

	const done = trackIds.filter((id) => downloadedIds?.has(id)).length
	const total = tracks ? tracks.length : queuedIds.length

	const state: CollectionDownloadState =
		queuedIds.length > 0
			? 'downloading'
			: !tracks
				? 'loading'
				: tracks.length === 0
					? 'empty'
					: done === total
						? 'downloaded'
						: 'ready'

	const confirm = (title: string, count: number, action: string, onPress: () => void) =>
		Alert.alert(title, t('common.trackCount', { count }), [
			{ text: t('common.cancel'), style: 'cancel' },
			{ text: action, onPress },
		])

	/** Downloads whichever of the tracks are missing. */
	const download = async (items: BaseItemDto[] = tracks ?? []) => {
		// Asked afresh, as the tracks may have only just been fetched
		const have = new Set((await ensureDownloadedTracks()).map((d) => d.trackId))
		const missing = items.filter(({ Id }) => !have.has(Id!))
		if (missing.length === 0) return

		const start = () => {
			downloadItems(missing, group).catch((error) =>
				handleError(error, LoggingContext.Downloads, 'download'),
			)
		}

		if (missing.length > CONFIRM_ABOVE)
			confirm(t('artist.downloadAll'), missing.length, t('common.ok'), start)
		else start()
	}

	const remove = () => {
		const action = () => removeDownloads(trackIds)

		if (alwaysConfirmRemoval || trackIds.length > CONFIRM_ABOVE)
			confirm(t('artist.removeDownloads'), trackIds.length, t('common.delete'), action)
		else action()
	}

	return {
		state,
		progress: total === 0 ? 0 : Math.min((done + running) / total, 1),
		done,
		total,
		removing,
		download,
		remove,
		cancel: () => cancelDownloads(queuedIds),
	}
}
