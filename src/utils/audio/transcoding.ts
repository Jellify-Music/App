import type { AudioBitrate } from '../../types/Audio/quality'
import { Platform } from 'nitro-ui-core'

/** The `AudioBitrate` of a transcoding url. Jellyfin leaves it out when it only remuxes the source. */
export function parseBitrateFromTranscodingUrl(transcodingUrl: string): AudioBitrate | undefined {
	const value = transcodingUrl
		.split('&')
		.find((part) => part.includes('AudioBitrate'))
		?.split('=')[1]
	return value ? parseInt(value) : undefined
}

/**
 * Determines if the given container represents an AAC transcode in relation to the device {@link Platform} profile.
 * @param container
 * @returns True if the container represents an AAC transcode for Android, false otherwise
 * @see ./device-profiles.ts
 */
export function isAndroidTranscode(container: string): boolean {
	return Platform.OS === 'android' && container.toUpperCase() === 'TS'
}
