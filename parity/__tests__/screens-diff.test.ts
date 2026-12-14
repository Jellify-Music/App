import { describe, expect, it } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PNG } from 'pngjs'
import { loadExpected } from '../lib/expected'
import { captureKey, diffScreens, loadMasks, type Mask } from '../screens-diff'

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

	it('marks captures that differ between two upstream runs as unstable and keeps the status of captures the rerun missed', () => {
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
		expect(status['home/size']).toBe('different')
		expect(status['home/masked']).toBe('different')

		const noisy = run(root, 'noisy', { 'home/size/1.png': onePixel })
		const sized = diffScreens({
			upstream,
			rewrite,
			upstreamAgain: noisy,
			diffDir: path.join(root, 'diffs4'),
		})
		expect(sized.find((pair) => pair.path === 'home/size')!.status).toBe('different')
	})

	it('marks a capture different when the rewrite also differs outside what changed upstream', () => {
		const block = (x0: number, y0: number) =>
			png(40, 40, (x, y) =>
				x >= x0 && x < x0 + 4 && y >= y0 && y < y0 + 4 ? [0, 0, 0] : undefined,
			)
		const blank = png(40, 40)
		const base = run(root, 'noise-upstream', {
			'player/inside/1.png': blank,
			'player/outside/1.png': blank,
		})
		const again = run(root, 'noise-again', {
			'player/inside/1.png': block(2, 2),
			'player/outside/1.png': block(2, 2),
		})
		const changed = run(root, 'noise-rewrite', {
			'player/inside/1.png': block(4, 4),
			'player/outside/1.png': block(30, 30),
		})
		const result = diffScreens({
			upstream: base,
			rewrite: changed,
			upstreamAgain: again,
			diffDir: path.join(root, 'diffs3'),
		})
		const byName = Object.fromEntries(result.map((pair) => [pair.path, pair]))
		expect(byName['player/inside']).toMatchObject({ status: 'unstable', beyondNoise: 0 })
		expect(byName['player/outside']).toMatchObject({
			status: 'different',
			beyondNoise: 16 / 1600,
		})
		expect(existsSync(byName['player/outside']!.diff!)).toBe(true)
	})
})

describe('diffScreens on a small change', () => {
	const root = mkdtempSync(path.join(tmpdir(), 'parity-cluster-'))
	const blank = png(600, 600)
	const icon = png(600, 600, (x, y) => (x < 16 && y < 16 ? [214, 88, 15] : undefined))
	const dots = png(600, 600, (x, y) =>
		x % 20 === 0 && y % 20 === 0 && y < 220 ? [214, 88, 15] : undefined,
	)
	const pairs = diffScreens({
		upstream: run(root, 'upstream', { 'icon/1.png': blank, 'dots/1.png': blank }),
		rewrite: run(root, 'rewrite', { 'icon/1.png': icon, 'dots/1.png': dots }),
		diffDir: path.join(root, 'diffs'),
	})
	const byPath = Object.fromEntries(pairs.map((pair) => [pair.path, pair]))

	it('marks a recoloured icon different though it covers under 0.1% of the pixels', () => {
		expect(byPath['icon']).toMatchObject({ status: 'different', diffPixels: 256 })
	})

	it('counts dense patches in 20 px squares', () => {
		const root = mkdtempSync(path.join(tmpdir(), 'parity-window-'))
		const blank = png(600, 600)
		const square = png(600, 600, (x, y) => (x < 11 && y < 11 ? [214, 88, 15] : undefined))
		const grid = png(600, 600, (x, y) =>
			x < 30 && y < 30 && x % 2 === 0 && y % 2 === 0 ? [214, 88, 15] : undefined,
		)
		const pairs = diffScreens({
			upstream: run(root, 'upstream', { 'square/1.png': blank, 'grid/1.png': blank }),
			rewrite: run(root, 'rewrite', { 'square/1.png': square, 'grid/1.png': grid }),
			diffDir: path.join(root, 'diffs'),
		})
		const status = Object.fromEntries(pairs.map((pair) => [pair.path, pair.status]))
		expect(status['square']).toBe('different')
		expect(status['grid']).toBe('same')
	})

	it('keeps scattered pixels under 0.1% the same', () => {
		expect(byPath['dots']).toMatchObject({ status: 'same', diffPixels: 330 })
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

describe('loading accepted entries', () => {
	const write = (name: string, text: string) => {
		const file = path.join(mkdtempSync(path.join(tmpdir(), 'parity-yaml-')), name)
		writeFileSync(file, text)
		return file
	}

	it('rejects a mask without a reason', () => {
		const file = write('masks.yaml', 'masks:\n  - screenshot: a/b\n    rects: [[0, 0, 1, 1]]\n')
		expect(() => loadMasks(file)).toThrow('needs a reason')
	})

	it('keeps only the masks of the platform being run', () => {
		const file = write(
			'masks.yaml',
			'masks:\n  - screenshot: a/b\n    platform: android\n    rects: [[0, 0, 1, 1]]\n    reason: x\n  - screenshot: c/d\n    rects: [[0, 0, 1, 1]]\n    reason: y\n',
		)
		expect(loadMasks(file, 'ios').map((m) => m.screenshot)).toEqual(['c/d'])
		expect(loadMasks(file, 'android').map((m) => m.screenshot)).toEqual(['a/b', 'c/d'])
	})

	it('rejects an expected difference without a reason or an issue', () => {
		expect(() =>
			loadExpected(write('e.yaml', 'screenshots:\n  - path: a/b\n    reason: x\n')),
		).toThrow('needs a reason and an issue')
		expect(
			loadExpected(
				write('f.yaml', 'screenshots:\n  - path: a/b\n    reason: x\n    issue: y\n'),
			).screenshots,
		).toHaveLength(1)
	})
})
