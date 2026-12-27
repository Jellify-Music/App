import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/DownloadStorage'

/**
 * Moves the player's downloads between storage volumes, which the player itself can't do.
 * A `directory` of undefined is the player's folder on the device.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridDownloadStorage' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridDownloadStorage' } })
export declare class DownloadStorage extends HybridObject {
	public constructor()

	/** Free bytes on the volume holding `directory`. */
	getFreeSpace(directory: string | undefined): number

	/**
	 * Copies a downloaded track into `directory`, verifies the copy and points the download's
	 * record at it. The original stays until {@link removeLeftoverCopies}.
	 */
	copyDownload(trackId: string, directory: string | undefined): Promise<void>

	/**
	 * Deletes files that a download's record no longer points at, on the device and in
	 * `sdCardDirectory`, keeping those of `keepTrackId` for the player.
	 */
	removeLeftoverCopies(sdCardDirectory: string, keepTrackId: string | undefined): Promise<void>
}
