import {
	clearImageMemoryCache as clearMemoryCache,
	imageCache,
} from '../../components/Global/utils/image'
import { captureError, LoggingContext } from '../../utils/logging'

/** Clears the in-memory image cache; the on-disk cache is left intact. */
export function clearImageMemoryCache(): void {
	clearMemoryCache()
}

/** Clears both image caches, resolving once the disk cache is empty. */
export async function clearImageCache(): Promise<void> {
	clearImageMemoryCache()

	try {
		await imageCache.clear()
	} catch (error) {
		captureError(error, LoggingContext.ImageCache, 'Failed to clear image disk cache')
	}
}

/** Size of the on-disk image cache in bytes. */
export function getImageCacheSize(): Promise<number> {
	return imageCache.getSize()
}
