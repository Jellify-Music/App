import { describe, expect, it } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PNG } from 'pngjs'
import { captureKey, diffScreens, type Mask } from '../screens-diff'

function png(
	width: number,
	height: number,
	paint?: (x: number, y: number) => number[] | undefined,
) {
	const image = new PNG({ width, height })
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const [r, g, b] = paint?.(x, y) ?? [255, 255, 255]
			image.data.set([r!, g!, b!, 255], (y * width + x) * 4)
		}
	return PNG.sync.write(image)
}

function run(root: string, name: string, files: Record<string, Buffer>) {
	const dir = path.join(root, name)
	for (const [file, bytes] of Object.entries(files)) {
		const target = path.join(dir, file)
		mkdirSync(path.dirname(target), { recursive: true })
		writeFileSync(target, bytes)
	}
	return dir
}

const white = png(10, 10)
const onePixel = png(10, 10, (x, y) => (x === 3 && y === 3 ? [0, 0, 0] : undefined))
const banner = png(10, 10, (_, y) => (y < 2 ? [0, 0, 255] : undefined))

describe('diffScreens', () => {
	const root = mkdtempSync(path.join(tmpdir(), 'parity-screens-'))
	const upstream = run(root, 'upstream', {
		'home/same/1.png': white,
		'home/pixel/1.png': white,
		'home/size/1.png': white,
		'home/masked/1.png': white,
		'home/only-upstream/1.png': white,
		'home/truncated/1.png': white,
	})
	const rewrite = run(root, 'rewrite', {
		'home/same/1.png': white,
		'home/pixel/1.png': onePixel,
		'home/size/1.png': png(10, 12),
		'home/masked/1.png': banner,
		'home/only-rewrite/1.png': white,
		'home/truncated/1.png': Buffer.alloc(0),
	})
	const masks: Mask[] = [{ screenshot: 'home/masked', rects: [[0, 0, 1, 0.2]], reason: 'test' }]
	const pairs = diffScreens({ upstream, rewrite, diffDir: path.join(root, 'diffs'), masks })
	const byPath = Object.fromEntries(pairs.map((pair) => [pair.path, pair]))

	it('pairs identical captures as same', () => {
		expect(byPath['home/same']).toMatchObject({ status: 'same', diffPixels: 0, occurrence: 1 })
	})

	it('counts a one-pixel change and writes the diff image', () => {
		expect(byPath['home/pixel']).toMatchObject({
			status: 'different',
			diffPixels: 1,
			diffRatio: 0.01,
		})
		expect(existsSync(byPath['home/pixel']!.diff!)).toBe(true)
	})

	it('reports a size mismatch as different with both sizes', () => {
		expect(byPath['home/size']).toMatchObject({
			status: 'different',
			diffRatio: 1,
			sizes: { upstream: [10, 10], rewrite: [10, 12] },
		})
	})

	it('ignores masked regions', () => {
		expect(byPath['home/masked']).toMatchObject({ status: 'same', diffPixels: 0 })
	})

	it('reports captures that only one run reached', () => {
		expect(byPath['home/only-upstream']!.status).toBe('missing-rewrite')
		expect(byPath['home/only-rewrite']!.status).toBe('missing-upstream')
		expect(byPath['home/truncated']).toMatchObject({ status: 'missing-rewrite', rewrite: null })
	})

	it('marks captures that differ between two upstream runs as unstable', () => {
		const again = run(root, 'again', {
			'home/same/1.png': white,
			'home/pixel/1.png': onePixel,
		})
		const result = diffScreens({
			upstream,
			rewrite,
			upstreamAgain: again,
			diffDir: path.join(root, 'diffs2'),
		})
		const status = Object.fromEntries(result.map((pair) => [pair.path, pair.status]))
		expect(status['home/same']).toBe('same')
		expect(status['home/pixel']).toBe('unstable')
		expect(status['home/masked']).toBe('unstable')
	})
})

describe('captureKey', () => {
	it('splits the screenshot path from its occurrence', () => {
		expect(captureKey('album/album_screen/3.png')).toEqual({
			path: 'album/album_screen',
			occurrence: 3,
		})
		expect(captureKey('final_state.png')).toEqual({ path: 'final_state', occurrence: 1 })
	})
})
