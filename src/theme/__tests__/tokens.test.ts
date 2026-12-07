import { afterEach, describe, expect, it } from 'bun:test'
import { Platform } from 'nitro-ui-core'
import {
	bodyLineHeights,
	lineBoxMetrics,
	sizableParagraphMetrics,
	sizableTextMetrics,
	textMeasurementRounding,
	type FontSizeToken,
} from '../tokens'

const SCALE = 3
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
		const metrics = sizableTextMetrics('3')
		expect(metrics.lineHeight).toBeCloseTo(20.6, 6)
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
	] as [FontSizeToken, number, number][])(
		'font %s in a %d pt line box is %d px tall',
		(fontSize, lineBox, pixels) => {
			const metrics = sizableTextMetrics(fontSize, {}, lineBox)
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
			const { lineHeight, layout } = sizableParagraphMetrics('2', { flex: 1 }) as {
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
		[26, 79],
		[34, 103],
		[25, 76],
	])('lays a %d pt heading line out in %d px, as upstream', (lineHeight, pixels) => {
		const { layout } = lineBoxMetrics(lineHeight) as { layout: { paddingBottom: number } }
		expect((lineHeight + layout.paddingBottom) * SCALE).toBeCloseTo(pixels, 6)
	})
})

describe('Android', () => {
	it('uses the line box as it is', () => {
		;(Platform as { OS: string }).OS = 'android'
		expect(sizableTextMetrics('3')).toEqual({ lineHeight: 22, layout: {} })
		expect(sizableParagraphMetrics('2')).toEqual({ lineHeight: 22, layout: {} })
		expect(lineBoxMetrics(26)).toEqual({ lineHeight: 26, layout: {} })
	})
})
