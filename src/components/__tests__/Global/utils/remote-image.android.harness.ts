import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { clearImageCache, clearImageMemoryCache } from '../../../../services/storage/images'
import { RemoteImage } from '../../../Global/utils/remote-image'

const images = 'http://127.0.0.1:9878'
const device = 'http://127.0.0.1:9879'

async function requestCount(path: string): Promise<number> {
	return Number(await (await fetch(`${images}/count${path}`)).text())
}

async function reset() {
	await fetch(`${images}/reset`)
	await clearImageCache()
}

beforeEach(reset)
afterEach(reset)

describe('RemoteImage on Android', () => {
	it('loads the image again when the Activity is recreated', async () => {
		await render(
			createElement(RemoteImage, {
				url: `${images}/image/recreate.png`,
				layout: { width: 50, height: 50 },
			}),
		)
		await waitFor(async () => expect(await requestCount('/image/recreate.png')).toBe(1), {
			timeout: 5000,
		})
		clearImageMemoryCache()
		await clearImageCache()
		expect((await fetch(`${device}/recreate`)).ok).toBe(true)
		await waitFor(
			async () => expect(await requestCount('/image/recreate.png')).toBeGreaterThanOrEqual(2),
			{
				timeout: 5000,
			},
		)
	}, 60000)
})
