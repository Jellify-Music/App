import { DownloadManager } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useDownloadQueueStore, type QueuedTrack } from '../../stores/downloads-queue'
import { chunk } from '../../utils/arrays'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'
import i18n from '../../i18n'

/** How many native downloads to cancel before letting the UI draw. */
const CANCEL_BATCH_SIZE = 25

let lastJob = 0
let failures = 0

const queued = () => useDownloadQueueStore.getState().tracks

export function enqueueTracks(items: BaseItemDto[], group: string | undefined): number {
	const job = ++lastJob
	useDownloadQueueStore.setState(({ tracks }) => ({
		tracks: {
			...tracks,
			...Object.fromEntries(
				items.map((item): [string, QueuedTrack] => [
					item.Id!,
					{ job, group, albumId: item.AlbumId ?? undefined },
				]),
			),
		},
	}))
	return job
}

export const isQueued = (trackId: string) => trackId in queued()

/** Whether this job still wants the track, rather than it having been stopped or finished. */
export const isQueuedBy = (trackId: string, job: number) => queued()[trackId]?.job === job

export function markHandedOver(downloadIds: ReadonlyMap<string, string>) {
	useDownloadQueueStore.setState(({ tracks }) => {
		const next = { ...tracks }
		for (const [trackId, downloadId] of downloadIds) {
			if (next[trackId]) next[trackId] = { ...next[trackId], downloadId }
		}
		return { tracks: next }
	})
}

export function releaseTracks(trackIds: Iterable<string>) {
	useDownloadQueueStore.setState(({ tracks }) => {
		const next = { ...tracks }
		let changed = false
		for (const trackId of trackIds) {
			if (!(trackId in next)) continue
			delete next[trackId]
			changed = true
		}
		return changed ? { tracks: next } : {}
	})
	reportFailures()
}

export function failTracks(trackIds: string[]) {
	failures += trackIds.filter(isQueued).length
	releaseTracks(trackIds)
}

/** One message for everything that failed, once nothing is left to download. */
function reportFailures() {
	if (failures === 0 || Object.keys(queued()).length > 0) return
	const count = failures
	failures = 0
	handleError(
		new Error(i18n.t('common.trackCount', { count })),
		LoggingContext.Downloads,
		'downloadIncomplete',
	)
}

/**
 * Stops these tracks' downloads, waiting or running. Other downloads carry on, and tracks already
 * downloaded stay.
 */
export async function cancelDownloads(trackIds: Iterable<string>): Promise<void> {
	const wanted = new Set(trackIds)

	// First, so that nothing more of these is handed over
	releaseTracks(wanted)

	// Newest first: the downloader starts its oldest waiting task as each running one stops
	const tasks = DownloadManager.getActiveDownloads()
		.filter((task) => wanted.has(task.trackId))
		.sort((a, b) => b.createdAt - a.createdAt)

	useDownloadQueueStore.setState(({ stopped }) => ({
		stopped: new Set([...stopped, ...tasks.map((task) => task.downloadId)]),
	}))

	for (const batch of chunk(tasks, CANCEL_BATCH_SIZE)) {
		// A download that can't be cancelled, having just finished say, isn't an error
		await Promise.allSettled(
			batch.map(async (task) => DownloadManager.cancelDownload(task.downloadId)),
		)
		await new Promise((resolve) => setTimeout(resolve, 0))
	}
}

export const cancelAllQueuedDownloads = () => cancelDownloads(Object.keys(queued()))

/** Forgets tracks the downloader no longer has, in case its last word about one was missed. */
export function reconcileDownloadQueue() {
	const handedOver = Object.entries(queued()).filter(([, track]) => track.downloadId)
	if (handedOver.length === 0) return

	const active = new Set(DownloadManager.getActiveDownloads().map((task) => task.trackId))
	releaseTracks(handedOver.map(([trackId]) => trackId).filter((trackId) => !active.has(trackId)))
}
