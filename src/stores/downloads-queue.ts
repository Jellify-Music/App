import { create } from 'zustand'

/** A track that has been asked for and hasn't finished downloading. */
export interface QueuedTrack {
	/** The `downloadItems` call that asked for it. */
	job: number
	albumId: string | undefined
	/** What it was asked for as part of, such as one artist's "download all". */
	group: string | undefined
	/** Set once the downloader has it. */
	downloadId?: string
}

interface DownloadQueueStore {
	tracks: Readonly<Record<string, QueuedTrack>>
	/** Cancelled download IDs, which the native side can still report progress for. */
	stopped: ReadonlySet<string>
}

/** Kept in memory only, as the native download queue is. */
export const useDownloadQueueStore = create<DownloadQueueStore>()(() => ({
	tracks: {},
	stopped: new Set<string>(),
}))
