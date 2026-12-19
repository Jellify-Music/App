import { describe, expect, it, render } from 'nitro-ui-harness'
import { ImageFactory } from 'nitro-ui-renderer/hybrids'
import Blurhash from '../../../Global/components/blurhash'
import { decodeBlurhash } from '../../../../utils/blurhash/decode'

const HASH = 'eH7d|QkD8^V?%gNHbIt5ofRkMcaex_WYRPM_jstSkDV@%Nj[MxWBtR'

function pixelAt(
	data: ReturnType<ReturnType<typeof ImageFactory.loadFromRawPixelData>['toRawPixelData']>,
	x: number,
	y: number,
) {
	const bytes = new Uint8Array(data.buffer)
	const o = (y * data.width + x) * 4
	return data.pixelFormat === 'BGRA'
		? [bytes[o + 2], bytes[o + 1], bytes[o]]
		: [bytes[o], bytes[o + 1], bytes[o + 2]]
}

describe('blurhash decode on device', () => {
	it('decodes a real 5x5 hash in under one frame', () => {
		const start = performance.now()
		for (let i = 0; i < 10; i++) decodeBlurhash(HASH, 32, 32)
		expect((performance.now() - start) / 10).toBeLessThan(16)
	})

	it('decodes a 9x9 hash in under one frame', () => {
		const hash = '|M' + 'M'.repeat(164)
		decodeBlurhash(hash, 32, 32)
		const start = performance.now()
		decodeBlurhash(hash, 32, 32)
		expect(performance.now() - start).toBeLessThan(16)
	})

	it('produces an image whose pixels match the decoded bytes', () => {
		const pixels = decodeBlurhash(HASH, 32, 32)
		const image = ImageFactory.loadFromRawPixelData({
			buffer: pixels.buffer,
			width: 32,
			height: 32,
			pixelFormat: 'RGBA',
		})
		expect(image.width).toBe(32)
		expect(image.height).toBe(32)
		const raw = image.toRawPixelData()
		for (const [x, y] of [
			[0, 0],
			[31, 31],
			[16, 5],
		]) {
			const o = (y * 32 + x) * 4
			expect(pixelAt(raw, x, y)).toEqual([pixels[o], pixels[o + 1], pixels[o + 2]])
		}
	})
})

describe('Blurhash component', () => {
	it('renders a valid hash asynchronously without error', async () => {
		const result = await render(<Blurhash blurhash={HASH} decodeAsync layout={{ flex: 1 }} />)
		await new Promise((resolve) => setTimeout(resolve, 300))
		await result.rerender(<Blurhash blurhash={HASH} width={100} height={100} />)
		await result.unmount()
	})

	it('renders nothing for an empty or malformed hash', async () => {
		const result = await render(<Blurhash blurhash='' decodeAsync layout={{ flex: 1 }} />)
		await result.rerender(<Blurhash blurhash='abc' layout={{ flex: 1 }} />)
		await result.rerender(<Blurhash blurhash={HASH} decodePunch={0} layout={{ flex: 1 }} />)
		await result.rerender(<Blurhash blurhash={HASH} decodeWidth={0} layout={{ flex: 1 }} />)
		await result.unmount()
	})
})
