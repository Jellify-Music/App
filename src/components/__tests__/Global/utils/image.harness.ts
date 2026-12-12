import { createElement } from 'react'
import { Platform } from 'nitro-ui-core'
import { afterEach, beforeEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import {
	clearImageCache,
	clearImageMemoryCache,
	getImageCacheSize,
} from '../../../../services/storage/images'
import { createRemoteImage, imageCache } from '../../../Global/utils/image'
import { RemoteImage } from '../../../Global/utils/remote-image'

const server = 'http://127.0.0.1:9878'

async function requestCount(path: string): Promise<number> {
	return Number(await (await fetch(`${server}/count${path}`)).text())
}

async function abortedCount(path: string): Promise<number> {
	return Number(await (await fetch(`${server}/aborted${path}`)).text())
}

async function reset() {
	await fetch(`${server}/reset`)
	await clearImageCache()
}

beforeEach(reset)
afterEach(reset)

describe('ImageCache', () => {
	it('round-trips bytes and reports the size', async () => {
		const bytes = new Uint8Array([1, 2, 3, 4, 5]).buffer
		await expect(imageCache.read('key')).resolves.toBeUndefined()
		await imageCache.write('key', bytes)
		expect(new Uint8Array((await imageCache.read('key'))!)).toEqual(
			new Uint8Array([1, 2, 3, 4, 5]),
		)
		await expect(getImageCacheSize()).resolves.toBe(5)
	})

	it('clears every entry', async () => {
		await imageCache.write('a', new ArrayBuffer(3))
		await imageCache.write('b', new ArrayBuffer(4))
		await imageCache.clear()
		await expect(imageCache.read('a')).resolves.toBeUndefined()
		await expect(getImageCacheSize()).resolves.toBe(0)
	})
})

describe('ImageCache eviction', () => {
	it('frees headroom when it trims so the next writes do not scan again', async () => {
		const limit = await imageCache.getSizeLimit()
		const entry = 1024 * 1024
		const count = Math.floor(limit / entry) + 1
		for (let index = 0; index < count; index++) {
			await imageCache.write(`trim-${index}`, new ArrayBuffer(entry))
		}
		expect(await getImageCacheSize()).toBeLessThanOrEqual(limit * 0.7 + entry)
		expect(await imageCache.read(`trim-${count - 1}`)).toBeDefined()
	}, 120_000)

	it('keeps every entry when a write finds the cache under its limit after a rescan', async () => {
		const limit = await imageCache.getSizeLimit()
		const entry = 1024 * 1024
		const count = Math.floor((limit * 0.86) / entry)
		for (let index = 0; index < count; index++) {
			await imageCache.write(`keep-${index}`, new ArrayBuffer(entry))
		}
		const before = await getImageCacheSize()
		expect(before).toBeLessThan(limit)
		await imageCache.write('keep-extra', new ArrayBuffer(1024))
		expect(await getImageCacheSize()).toBe(before + 1024)
		expect(await imageCache.read('keep-0')).toBeDefined()
	}, 120_000)

	it('evicts the oldest entries once the size limit is exceeded', async () => {
		const limit = await imageCache.getSizeLimit()
		const entry = 8 * 1024 * 1024
		const count = Math.ceil(limit / entry) + 3
		for (let index = 0; index < count; index++) {
			await imageCache.write(`evict-${index}`, new ArrayBuffer(entry))
		}
		await expect(imageCache.read('evict-0')).resolves.toBeUndefined()
		await expect(imageCache.read('evict-1')).resolves.toBeUndefined()
		expect(await imageCache.read(`evict-${count - 1}`)).toBeDefined()
		expect(await getImageCacheSize()).toBeLessThanOrEqual(limit)
	}, 120_000)
})

describe('createRemoteImage', () => {
	it('downloads once and serves later loads from memory', async () => {
		const url = `${server}/image/1.png`
		const image = await createRemoteImage(url).image.loadImage()
		expect(image.width).toBe(1)
		await createRemoteImage(url).image.loadImage()
		await expect(requestCount('/image/1.png')).resolves.toBe(1)
	})

	it('decodes once for repeated loads of the same handle on Android', async () => {
		if (Platform.OS !== 'android') return
		const handle = createRemoteImage(`${server}/image/5.png`)
		const first = await handle.image.loadImage()
		await new Promise((resolve) => setTimeout(resolve, 50))
		expect(await handle.image.loadImage()).toBe(first)
	})

	it('serves from disk after the memory cache is cleared', async () => {
		const url = `${server}/image/2.png`
		await createRemoteImage(url).image.loadImage()
		clearImageMemoryCache()
		await createRemoteImage(url).image.loadImage()
		await expect(requestCount('/image/2.png')).resolves.toBe(1)
		await expect(getImageCacheSize()).resolves.toBeGreaterThan(0)
	})

	it('downloads again after the whole cache is cleared', async () => {
		const url = `${server}/image/3.png`
		await createRemoteImage(url).image.loadImage()
		await clearImageCache()
		await expect(getImageCacheSize()).resolves.toBe(0)
		await createRemoteImage(url).image.loadImage()
		await expect(requestCount('/image/3.png')).resolves.toBe(2)
	})

	it('shares one request between concurrent loads', async () => {
		const url = `${server}/image/4.png`
		await Promise.all([
			createRemoteImage(url).image.loadImage(),
			createRemoteImage(url).image.loadImage(),
		])
		await expect(requestCount('/image/4.png')).resolves.toBe(1)
	})

	it('reports a failed request and rejects', async () => {
		const onFailure = fn()
		await expect(
			createRemoteImage(`${server}/missing.png`, onFailure).image.loadImage(),
		).rejects.toBeDefined()
		expect(onFailure).toHaveBeenCalledTimes(1)
	})

	it('aborts a pending load when released and does not report a failure', async () => {
		const onFailure = fn()
		const handle = createRemoteImage(`${server}/slow/1.png`, onFailure)
		const load = handle.image.loadImage()
		await waitFor(async () => expect(await requestCount('/slow/1.png')).toBe(1))
		handle.release()
		await expect(load).rejects.toBeDefined()
		await waitFor(async () => expect(await abortedCount('/slow/1.png')).toBe(1))
		expect(onFailure).not.toHaveBeenCalled()
	})

	it('keeps a shared request alive until every handle is released', async () => {
		const url = `${server}/slow/2.png`
		const first = createRemoteImage(url)
		const second = createRemoteImage(url)
		const loads = [first.image.loadImage(), second.image.loadImage()]
		await waitFor(async () => expect(await requestCount('/slow/2.png')).toBe(1))
		first.release()
		await expect(loads[0]).resolves.toBeDefined()
		expect(await abortedCount('/slow/2.png')).toBe(0)
	})
})

describe('RemoteImage', () => {
	it('aborts the previous load when a recycled view gets a new url and when it unmounts', async () => {
		const a = `${server}/slow/3.png`
		const b = `${server}/slow/4.png`
		const view = await render(
			createElement(RemoteImage, { url: a, layout: { width: 50, height: 50 } }),
		)
		await waitFor(async () => expect(await requestCount('/slow/3.png')).toBe(1))
		await view.rerender(
			createElement(RemoteImage, { url: b, layout: { width: 50, height: 50 } }),
		)
		await waitFor(async () => expect(await abortedCount('/slow/3.png')).toBe(1))
		await waitFor(async () => expect(await requestCount('/slow/4.png')).toBe(1))
		await view.unmount()
		await waitFor(async () => expect(await abortedCount('/slow/4.png')).toBe(1))
	})

	it('reloads a mounted image from disk when the memory cache is cleared', async () => {
		const url = `${server}/image/10.png`
		const view = await render(
			createElement(RemoteImage, { url, layout: { width: 50, height: 50 } }),
		)
		await waitFor(async () => expect(await requestCount('/image/10.png')).toBe(1))
		clearImageMemoryCache()
		await new Promise((resolve) => setTimeout(resolve, 500))
		await expect(requestCount('/image/10.png')).resolves.toBe(1)
		await view.unmount()
	})

	it('loads from disk after the memory cache is cleared without a network request', async () => {
		const url = `${server}/image/9.png`
		const view = await render(
			createElement(RemoteImage, { url, layout: { width: 50, height: 50 } }),
		)
		await waitFor(async () => expect(await requestCount('/image/9.png')).toBe(1))
		await view.unmount()
		clearImageMemoryCache()
		await createRemoteImage(url).image.loadImage()
		await expect(requestCount('/image/9.png')).resolves.toBe(1)
	})
})
