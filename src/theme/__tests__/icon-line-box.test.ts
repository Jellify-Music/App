import { describe, expect, it } from 'bun:test'
import { iconLineBox } from '../icon-line-box'

const pixelsOf = (size: number, platform: 'ios' | 'android', scale: number) => {
	const box = iconLineBox(size, platform, scale)
	return {
		width: box.width === undefined ? undefined : box.width * scale,
		height: box.height * scale,
		baselineShift: box.baselineShift * scale,
	}
}

describe('iconLineBox', () => {
	it.each([
		[16, 49],
		[18, 55],
		[22, 67],
		[28, 85],
		[34, 103],
		[42, 127],
		[44, 133],
		[18.72, 57],
	])('size %d on iOS @3x sits in a %d px square', (size, side) => {
		const pixels = pixelsOf(size, 'ios', 3)
		expect(pixels.width).toBeCloseTo(side, 6)
		expect(pixels.height).toBeCloseTo(side, 6)
	})

	it.each([
		[16, 0],
		[18, 1],
		[22, 0],
		[28, 0],
		[34, 1],
		[44, 0],
	])('size %d on iOS @3x draws its baseline %d px lower', (size, shift) => {
		expect(pixelsOf(size, 'ios', 3).baselineShift).toBeCloseTo(shift, 6)
	})

	it.each([
		[34, 2.625, 92, 1],
		[28, 2.625, 76, 1],
		[18, 2.625, 50, 1],
		[32, 2.625, 86, 2],
		[52, 1, 54, 2],
		[34, 3.5, 122, 2],
	])('size %d at %d sits in a %d px box, baseline %d px lower', (size, scale, height, shift) => {
		const pixels = pixelsOf(size, 'android', scale)
		expect(pixels.width).toBeUndefined()
		expect(pixels.height).toBeCloseTo(height, 6)
		expect(pixels.baselineShift).toBeCloseTo(shift, 6)
	})
})
