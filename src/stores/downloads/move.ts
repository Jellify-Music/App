import { create } from 'zustand'

/** Progress of a move of downloads between the device and the SD card. */
export type MoveProgress = { done: number; total: number }

/** Outlives the sheet that starts the move, so dismissing it doesn't lose the progress. */
const useDownloadMoveStore = create<{ progress: MoveProgress | undefined }>()(() => ({
	progress: undefined,
}))

export default useDownloadMoveStore
