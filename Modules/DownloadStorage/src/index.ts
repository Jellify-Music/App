import type { DownloadStorage } from './DownloadStorage.nitro'
import { DownloadStorage as HybridDownloadStorage } from './DownloadStorage.nitro'

export type { DownloadStorage }

// Created on first use: the module exists on Android only
let instance: DownloadStorage | undefined
const downloadStorage = () => (instance ??= new HybridDownloadStorage())

export const getFreeSpaceSync = (directory?: string): number =>
	downloadStorage().getFreeSpace(directory)

export const copyDownload = (trackId: string, directory?: string): Promise<void> =>
	downloadStorage().copyDownload(trackId, directory)

export const removeLeftoverCopies = (
	sdCardDirectory: string,
	keepTrackId?: string,
): Promise<void> => downloadStorage().removeLeftoverCopies(sdCardDirectory, keepTrackId)
