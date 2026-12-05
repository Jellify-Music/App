import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

export const SAME_RATIO = 0.001
const THRESHOLD = 0.1

export type PairStatus = 'same' | 'different' | 'missing-upstream' | 'missing-rewrite' | 'unstable'

export type ScreenPair = {
	path: string
	occurrence: number
	upstream: string | null
	rewrite: string | null
	diff: string | null
	diffPixels: number
	diffRatio: number
	status: PairStatus
	sizes?: { upstream: [number, number]; rewrite: [number, number] }
}

export type Mask = { screenshot: string; rects: [number, number, number, number][]; reason: string }

export function loadMasks(file: string): Mask[] {
	if (!existsSync(file)) return []
	const parsed = Bun.YAML.parse(readFileSync(file, 'utf8')) as { masks?: Mask[] } | null
	return parsed?.masks ?? []
}

/** One byte per pixel, non-zero where a mask rectangle (fractions of the image) covers it. */
export function ignoreMask(
	screenshot: string,
	masks: readonly Mask[],
	width: number,
	height: number,
) {
	const rects = masks
		.filter((mask) => new Bun.Glob(mask.screenshot).match(screenshot))
		.flatMap((mask) => mask.rects)
	if (rects.length === 0) return undefined
	const mask = new Uint8Array(width * height)
	for (const [x, y, w, h] of rects) {
		const x0 = Math.max(0, Math.floor(x * width))
		const y0 = Math.max(0, Math.floor(y * height))
		const x1 = Math.min(width, Math.ceil((x + w) * width))
		const y1 = Math.min(height, Math.ceil((y + h) * height))
		for (let row = y0; row < y1; row++) mask.fill(1, row * width + x0, row * width + x1)
	}
	return mask
}

export function compareImages(a: PNG, b: PNG, mask?: Uint8Array) {
	if (a.width !== b.width || a.height !== b.height) {
		const pixels = Math.max(a.width * a.height, b.width * b.height)
		return { diffPixels: pixels, diffRatio: 1, diff: null }
	}
	const diff = new PNG({ width: a.width, height: a.height })
	const diffPixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
		threshold: THRESHOLD,
		ignoreMask: mask,
	})
	return { diffPixels, diffRatio: diffPixels / (a.width * a.height), diff }
}

function readPng(file: string) {
	try {
		return PNG.sync.read(readFileSync(file))
	} catch {
		return null
	}
}

export function listCaptures(dir: string) {
	if (!existsSync(dir)) return []
	return [...new Bun.Glob('**/*.png').scanSync({ cwd: dir })].sort()
}

export function captureKey(relative: string) {
	const match = relative.match(/^(.*)\/(\d+)\.png$/)
	return match
		? { path: match[1]!, occurrence: Number(match[2]) }
		: { path: relative.replace(/\.png$/, ''), occurrence: 1 }
}

/**
 * Pairs the captures of two runs by path. With a second upstream run, a capture that differs
 * between the two upstream runs is `unstable`.
 */
export function diffScreens(options: {
	upstream: string
	rewrite: string
	upstreamAgain?: string
	diffDir: string
	masks?: readonly Mask[]
}): ScreenPair[] {
	const { upstream, rewrite, upstreamAgain, diffDir, masks = [] } = options
	const files = [...new Set([...listCaptures(upstream), ...listCaptures(rewrite)])].sort()
	return files.map((relative) => {
		const key = captureKey(relative)
		const a = path.join(upstream, relative)
		const b = path.join(rewrite, relative)
		const base = { ...key, diff: null, diffPixels: 0, diffRatio: 0 }
		const imageA = readPng(a)
		const imageB = readPng(b)
		if (!imageA)
			return { ...base, upstream: null, rewrite: imageB && b, status: 'missing-upstream' }
		if (!imageB) return { ...base, upstream: a, rewrite: null, status: 'missing-rewrite' }
		const mask = ignoreMask(key.path, masks, imageA.width, imageA.height)
		const result = compareImages(imageA, imageB, mask)
		let diffFile: string | null = null
		if (result.diff) {
			diffFile = path.join(diffDir, relative)
			mkdirSync(path.dirname(diffFile), { recursive: true })
			writeFileSync(diffFile, PNG.sync.write(result.diff))
		}
		let status: PairStatus = result.diffRatio <= SAME_RATIO ? 'same' : 'different'
		if (upstreamAgain) {
			const c = path.join(upstreamAgain, relative)
			const imageC = readPng(c)
			const stable =
				imageC !== null && compareImages(imageA, imageC, mask).diffRatio <= SAME_RATIO
			if (!stable) status = 'unstable'
		}
		const pair: ScreenPair = {
			...key,
			upstream: a,
			rewrite: b,
			diff: diffFile,
			diffPixels: result.diffPixels,
			diffRatio: result.diffRatio,
			status,
		}
		if (imageA.width !== imageB.width || imageA.height !== imageB.height)
			pair.sizes = {
				upstream: [imageA.width, imageA.height],
				rewrite: [imageB.width, imageB.height],
			}
		return pair
	})
}
