import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'

export const SAME_RATIO = 0.001
const THRESHOLD = 0.1
const NOISE_MARGIN = 8
const CLUSTER_WINDOW = 20
const CLUSTER_PIXELS = 100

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
	beyondNoise?: number
	sizes?: { upstream: [number, number]; rewrite: [number, number] }
}

export type Mask = {
	screenshot: string
	platform?: 'android' | 'ios'
	rects: [number, number, number, number][]
	reason: string
}

export function loadMasks(file: string, platform?: string): Mask[] {
	if (!existsSync(file)) return []
	const parsed = Bun.YAML.parse(readFileSync(file, 'utf8')) as { masks?: Mask[] } | null
	const masks = parsed?.masks ?? []
	for (const mask of masks)
		if (!mask.reason?.trim()) throw new Error(`Mask for ${mask.screenshot} needs a reason`)
	return masks.filter((mask) => !mask.platform || !platform || mask.platform === platform)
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

/** `mask` plus every pixel within `NOISE_MARGIN` of one that differs between `a` and `b`. */
export function noiseMask(a: PNG, b: PNG, mask?: Uint8Array) {
	const { width, height } = a
	const diff = new PNG({ width, height })
	pixelmatch(a.data, b.data, diff.data, width, height, {
		threshold: THRESHOLD,
		ignoreMask: mask,
		diffMask: true,
	})
	const rows = new Uint8Array(width * height)
	for (let y = 0; y < height; y++) {
		let last = -Infinity
		for (let x = 0; x < width; x++) {
			if (diff.data[(y * width + x) * 4 + 3]) last = x
			if (x - last <= NOISE_MARGIN) rows[y * width + x] = 1
		}
		last = Infinity
		for (let x = width - 1; x >= 0; x--) {
			if (diff.data[(y * width + x) * 4 + 3]) last = x
			if (last - x <= NOISE_MARGIN) rows[y * width + x] = 1
		}
	}
	const out = mask ? Uint8Array.from(mask) : new Uint8Array(width * height)
	for (let x = 0; x < width; x++) {
		let last = -Infinity
		for (let y = 0; y < height; y++) {
			if (rows[y * width + x]) last = y
			if (y - last <= NOISE_MARGIN) out[y * width + x] = 1
		}
		last = Infinity
		for (let y = height - 1; y >= 0; y--) {
			if (rows[y * width + x]) last = y
			if (last - y <= NOISE_MARGIN) out[y * width + x] = 1
		}
	}
	return out
}

export function compareImages(a: PNG, b: PNG, mask?: Uint8Array) {
	if (a.width !== b.width || a.height !== b.height) {
		const pixels = Math.max(a.width * a.height, b.width * b.height)
		return { diffPixels: pixels, diffRatio: 1, cluster: pixels, diff: null }
	}
	const diff = new PNG({ width: a.width, height: a.height })
	const options = { threshold: THRESHOLD, ignoreMask: mask }
	const diffPixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, options)
	const ratio = diffPixels / (a.width * a.height)
	const cluster =
		diffPixels > CLUSTER_PIXELS && ratio <= SAME_RATIO
			? pixelmatch(a.data, b.data, undefined, a.width, a.height, {
					...options,
					windowSize: CLUSTER_WINDOW,
				})
			: diffPixels
	return { diffPixels, diffRatio: ratio, cluster, diff }
}

/** More than 0.1% of the pixels, or a dense patch such as a recoloured icon. */
function differs(result: { diffRatio: number; cluster: number }) {
	return result.diffRatio > SAME_RATIO || result.cluster > CLUSTER_PIXELS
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
 * between the two upstream runs is `unstable` unless the rewrite also differs outside the
 * regions that changed between them (`beyondNoise`), which makes it `different`.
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
		let result = compareImages(imageA, imageB, mask)
		let status: PairStatus = differs(result) ? 'different' : 'same'
		let beyondNoise: number | undefined
		if (upstreamAgain && result.diff) {
			const imageC = readPng(path.join(upstreamAgain, relative))
			const sized = imageC?.width === imageA.width && imageC.height === imageA.height
			if (imageC && (!sized || differs(compareImages(imageA, imageC, mask)))) {
				status = 'unstable'
				if (sized) {
					const beyond = compareImages(imageA, imageB, noiseMask(imageA, imageC, mask))
					beyondNoise = beyond.diffRatio
					if (differs(beyond)) status = 'different'
					result = { ...result, diff: beyond.diff }
				}
			}
		}
		let diffFile: string | null = null
		if (result.diff) {
			diffFile = path.join(diffDir, relative)
			mkdirSync(path.dirname(diffFile), { recursive: true })
			writeFileSync(diffFile, PNG.sync.write(result.diff))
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
		if (beyondNoise !== undefined) pair.beyondNoise = beyondNoise
		if (imageA.width !== imageB.width || imageA.height !== imageB.height)
			pair.sizes = {
				upstream: [imageA.width, imageA.height],
				rewrite: [imageB.width, imageB.height],
			}
		return pair
	})
}
