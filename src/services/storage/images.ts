import {
	clearImageMemoryCache as clearMemoryCache,
	imageCache,
} from '../../components/Global/utils/image'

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
		console.error('Failed to clear image disk cache', error)
	}
}

/** Size of the on-disk image cache in bytes. */
export function getImageCacheSize(): Promise<number> {
	return imageCache.getSize()
}
