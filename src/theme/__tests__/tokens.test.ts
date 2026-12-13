import { afterEach, describe, expect, it } from 'bun:test'
import { Platform } from 'nitro-ui-core'
import { DEFAULT_FONT_METRICS } from 'dorisha/fonts'
import {
	bodyLineHeights,
	lineBoxMetrics,
	sizableParagraphMetrics,
	sizableTextMetrics,
	textMeasurementRounding,
	type FontSizeToken,
} from '../tokens'

const SCALE = 3

// Upstream was measured in Figtree, before Allo became the default font
const FIGTREE = DEFAULT_FONT_METRICS
const originalOS = Platform.OS

afterEach(() => {
	;(Platform as { OS: string }).OS = originalOS
})

const paddingOf = ({ layout }: ReturnType<typeof sizableTextMetrics>) =>
	'paddingBottom' in layout ? layout.paddingBottom : 0

const boxPixels = (metrics: ReturnType<typeof sizableTextMetrics>) =>
	Math.ceil(metrics.lineHeight * SCALE) + paddingOf(metrics) * SCALE

describe('textMeasurementRounding', () => {
	it.each([
		[22, 67],
		[17, 52],
		[44, 133],
		[20.6, 62],
		[22.1, 67],
	])('rounds %d pt up to %d px on @3x like React Native', (points, pixels) => {
		expect(textMeasurementRounding(points) * SCALE).toBeCloseTo(pixels, 6)
	})
})

describe('sizableTextMetrics on iOS @3x', () => {
	it('lays a 16 pt line out in 67 px (22.33 pt), as upstream', () => {
		const metrics = sizableTextMetrics('3', {}, undefined, FIGTREE)
		expect(metrics.lineHeight).toBeCloseTo(20 + 2 / 3, 2)
		expect(paddingOf(metrics) * SCALE).toBeCloseTo(5, 6)
		expect(boxPixels(metrics)).toBeCloseTo(67, 6)
	})

	it.each([
		['1', bodyLineHeights['4'], 67],
		['2', bodyLineHeights['4'], 67],
		['3', bodyLineHeights['4'], 67],
		['4', bodyLineHeights['4'], 67],
		['2', bodyLineHeights['2'], 52],
		['3', bodyLineHeights['3'], 61],
		['5', bodyLineHeights['5'], 76],
		['6', bodyLineHeights['6'], 82],
	] as [FontSizeToken, number, number][])(
		'font %s in a %d pt line box is %d px tall',
		(fontSize, lineBox, pixels) => {
			const metrics = sizableTextMetrics(fontSize, {}, lineBox, FIGTREE)
			expect(boxPixels(metrics)).toBeCloseTo(pixels, 6)
			expect(paddingOf(metrics) * SCALE).toBeCloseTo(
				Math.round(paddingOf(metrics) * SCALE),
				6,
			)
		},
	)

	it('keeps the layout it is given', () => {
		expect(sizableTextMetrics('2', { flex: 1 }).layout.flex).toBe(1)
	})
})

describe('sizableParagraphMetrics on iOS @3x', () => {
	it.each([1, 2, 3])(
		'%d lines of 14 pt text end on the pixel React Native rounds to',
		(lines) => {
			const { lineHeight, layout } = sizableParagraphMetrics('2', { flex: 1 }, FIGTREE) as {
				lineHeight: number
				layout: { flex: number; marginTop: number; paddingBottom: number }
			}
			const occupied = layout.marginTop + lineHeight * lines + layout.paddingBottom
			expect(occupied * SCALE).toBeCloseTo(
				textMeasurementRounding(lineHeight * lines) * SCALE,
				6,
			)
			expect(layout.flex).toBe(1)
		},
	)
})

describe('lineBoxMetrics on iOS @3x', () => {
	it.each([
		[22, 26, 79],
		[28, 34, 103],
		[20, 25, 76],
		[24, 29, 88],
	])(
		'lays a %d pt heading in a %d pt line out in %d px, as upstream',
		(fontSize, lineBox, pixels) => {
			expect(boxPixels(lineBoxMetrics(fontSize, lineBox, {}, FIGTREE))).toBeCloseTo(pixels, 6)
		},
	)

	// NitroUI draws the baseline at the leading above the glyphs plus the ascent, rounded to the nearest pixel
	const baselinePixels = (fontSize: number, { lineHeight }: { lineHeight: number }) =>
		Math.round((lineHeight - fontSize * 1.2 + fontSize * 0.95) * SCALE)

	// Upstream's last ink row below the frame top, for text without descenders, on an iPhone 17 Pro
	it.each([
		['Welcome!', 28, 34, 81],
		['12.4.0', 22, 26, 62],
		['Recent Artists', 24, 29, 69],
		['Select Genres', 24, 27, 63],
		['!T.O.O.H.!', 14, 22, 48],
	])(
		'puts the baseline of "%s" (%d pt in a %d pt line) %d px down, as upstream',
		(_, fontSize, lineBox, pixels) => {
			expect(baselinePixels(fontSize, lineBoxMetrics(fontSize, lineBox, {}, FIGTREE))).toBe(
				pixels,
			)
		},
	)

	it('puts the baseline on a whole pixel when React Native centres the glyphs', () => {
		for (const [fontSize, lineBox] of [
			[28, 34],
			[20, 25],
			[24, 29],
			[16, 22],
		] as const) {
			const { lineHeight } = lineBoxMetrics(fontSize, lineBox, {}, FIGTREE)
			const baseline = (lineHeight - fontSize * 1.2 + fontSize * 0.95) * SCALE
			expect(baseline).toBeCloseTo(Math.round(baseline), 1)
		}
	})

	it('keeps a line box shorter than the font, which React Native does not offset', () => {
		expect(lineBoxMetrics(22, 26).lineHeight).toBe(26)
		expect(sizableTextMetrics('6', {}, bodyLineHeights['6']).lineHeight).toBe(27)
	})
})

describe('Android', () => {
	it('uses the line box as it is', () => {
		;(Platform as { OS: string }).OS = 'android'
		expect(sizableTextMetrics('3')).toEqual({ lineHeight: 22, layout: {} })
		expect(sizableParagraphMetrics('2')).toEqual({ lineHeight: 22, layout: {} })
		expect(lineBoxMetrics(22, 26)).toEqual({ lineHeight: 26, layout: {} })
	})
})
