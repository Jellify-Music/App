import { Platform } from 'nitro-ui-core'
import { ImageCache } from 'app-imagecache'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'

const MEMORY_CACHE_LIMIT_BYTES = 64 * 1024 * 1024

export const imageCache = new ImageCache()

type Request = { promise: Promise<ArrayBuffer>; controller: AbortController; refs: number }

const memoryCache = new Map<string, ArrayBuffer>()
const requests = new Map<string, Request>()
let memoryCacheBytes = 0

function remember(url: string, data: ArrayBuffer) {
	if (data.byteLength > MEMORY_CACHE_LIMIT_BYTES) return
	memoryCache.set(url, data)
	memoryCacheBytes += data.byteLength
	for (const [key, value] of memoryCache) {
		if (memoryCacheBytes <= MEMORY_CACHE_LIMIT_BYTES) break
		memoryCache.delete(key)
		memoryCacheBytes -= value.byteLength
	}
}

async function download(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
	const cached = await imageCache.read(url).catch(() => undefined)
	if (cached) return cached
	const response = await fetch(url, { signal })
	if (!response.ok) throw new Error(`Image request failed (HTTP ${response.status})`)
	const data = await response.arrayBuffer()
	await imageCache.write(url, data).catch(() => {})
	return data
}

function acquire(url: string): { promise: Promise<ArrayBuffer>; release: () => void } {
	const hit = memoryCache.get(url)
	if (hit) {
		memoryCache.delete(url)
		memoryCache.set(url, hit)
		return { promise: Promise.resolve(hit), release() {} }
	}
	let request = requests.get(url)
	if (!request) {
		const controller = new AbortController()
		const created: Request = {
			controller,
			refs: 0,
			promise: download(url, controller.signal)
				.then((data) => {
					remember(url, data)
					return data
				})
				.finally(() => {
					if (requests.get(url) === created) requests.delete(url)
				}),
		}
		request = created
		requests.set(url, created)
	}
	const shared = request
	shared.refs++
	let released = false
	return {
		promise: shared.promise,
		release() {
			if (released) return
			released = true
			if (--shared.refs > 0) return
			if (requests.get(url) === shared) requests.delete(url)
			shared.controller.abort()
		},
	}
}

export type RemoteImageHandle = {
	image: ImageLoader
	/** Aborts the loads this handle started that no other handle is waiting on. */
	release: () => void
}

/** Creates an `image` prop value for a remote URL, backed by a memory and an on-disk cache. */
export function createRemoteImage(
	url: string,
	onFailure?: (error: unknown) => void,
): RemoteImageHandle {
	const active = new Set<() => void>()
	let released = false
	const image = new ImageLoader(
		async () => {
			const { promise, release } = acquire(url)
			active.add(release)
			try {
				return await promise
			} catch (error) {
				if (!released) onFailure?.(error)
				throw error
			} finally {
				active.delete(release)
			}
		},
		{ allowCaching: Platform.OS === 'android' },
	)
	return {
		image,
		release() {
			released = true
			for (const release of [...active]) release()
		},
	}
}

const memoryClearListeners = new Set<() => void>()

export function onImageMemoryCleared(listener: () => void): () => void {
	memoryClearListeners.add(listener)
	return () => {
		memoryClearListeners.delete(listener)
	}
}

export function clearImageMemoryCache() {
	memoryCache.clear()
	memoryCacheBytes = 0
	memoryClearListeners.forEach((notify) => notify())
}
