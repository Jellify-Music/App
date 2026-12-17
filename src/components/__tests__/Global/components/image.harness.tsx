import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models'
import ItemImage from '../../../Global/components/image'
import useJellifyStore from '../../../../stores/auth'
import {
	clearImageCache,
	clearImageMemoryCache,
	getImageCacheSize,
} from '../../../../services/storage/images'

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

const withArtwork = (Id: string) => ({ Id, ImageTags: { Primary: 'tag' } })
const settle = () => new Promise((resolve) => setTimeout(resolve, 300))

beforeEach(async () => {
	useJellifyStore.setState({ server: { url: server, address: '127.0.0.1:9878' } })
	await reset()
})

afterEach(async () => {
	useJellifyStore.setState({ server: undefined })
	await reset()
})

describe('ItemImage', () => {
	it('requests the resolved url once and reuses it on the next visit', async () => {
		const path = '/Items/item-1/Images/Primary'
		const first = await render(<ItemImage item={withArtwork('item-1')} width='6' height='6' />)
		await waitFor(async () => expect(await requestCount(path)).toBe(1))
		await first.unmount()

		const second = await render(<ItemImage item={withArtwork('item-1')} width='6' height='6' />)
		await settle()
		await second.unmount()
		expect(await requestCount(path)).toBe(1)
	})

	it('serves cached artwork from disk after the memory cache is cleared', async () => {
		const path = '/Items/item-2/Images/Primary'
		const first = await render(
			<ItemImage item={withArtwork('item-2')} width={80} height={80} />,
		)
		await waitFor(async () => expect(await getImageCacheSize()).toBeGreaterThan(0))
		await first.unmount()
		clearImageMemoryCache()

		const second = await render(
			<ItemImage item={withArtwork('item-2')} width={80} height={80} />,
		)
		await settle()
		await second.unmount()
		expect(await requestCount(path)).toBe(1)
	})

	it('requests again after both caches are cleared', async () => {
		const path = '/Items/item-3/Images/Primary'
		const first = await render(
			<ItemImage item={withArtwork('item-3')} width={80} height={80} />,
		)
		await waitFor(async () => expect(await requestCount(path)).toBe(1))
		await first.unmount()
		await clearImageCache()

		const second = await render(
			<ItemImage item={withArtwork('item-3')} width={80} height={80} />,
		)
		await waitFor(async () => expect(await requestCount(path)).toBe(2))
		await second.unmount()
	})

	it('falls back to the logo when the request fails and resets when the item changes', async () => {
		const failing = '/Items/missing-1/Images/Primary'
		const view = await render(
			<ItemImage item={withArtwork('missing-1')} width={80} height={80} />,
		)
		await waitFor(async () => expect(await requestCount(failing)).toBe(1))
		await settle()
		await view.rerender(<ItemImage item={withArtwork('item-4')} width={80} height={80} />)
		await waitFor(async () =>
			expect(await requestCount('/Items/item-4/Images/Primary')).toBe(1),
		)
		await view.unmount()
	})

	it('makes no request when the item has no id', async () => {
		const view = await render(<ItemImage item={{ Name: 'x' }} width={80} height={80} />)
		await settle()
		await view.unmount()
		expect(await requestCount('/Items/undefined/Images/Primary')).toBe(0)
	})

	it('aborts the previous load when a recycled view shows another item', async () => {
		const view = await render(<ItemImage item={withArtwork('slow-1')} width={80} height={80} />)
		await waitFor(async () =>
			expect(await requestCount('/Items/slow-1/Images/Primary')).toBe(1),
		)
		await view.rerender(<ItemImage item={withArtwork('slow-2')} width={80} height={80} />)
		await waitFor(async () =>
			expect(await abortedCount('/Items/slow-1/Images/Primary')).toBe(1),
		)
		await waitFor(async () =>
			expect(await requestCount('/Items/slow-2/Images/Primary')).toBe(1),
		)
		await view.unmount()
		await waitFor(async () =>
			expect(await abortedCount('/Items/slow-2/Images/Primary')).toBe(1),
		)
	})

	it('renders every type, shape and size option without error', async () => {
		const item = {
			...withArtwork('item-5'),
			ImageBlurHashes: { Primary: { tag: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj' } },
		}
		const view = await render(<ItemImage item={item} width='4' height='4' circular elevate />)
		await view.rerender(
			<ItemImage item={item} width={100} height={100} cornered type={ImageType.Primary} />,
		)
		await view.rerender(
			<ItemImage
				item={item}
				imageOptions={{ maxWidth: 250, maxHeight: 250, quality: 100 }}
				customBlurhash=''
			/>,
		)
		await view.unmount()
	})
})
