import { describe, expect, it } from 'bun:test'
import { iconLineBox } from '../icon-line-box'

const pixelsOf = (size: number, scale: number) => {
	const box = iconLineBox(size, 'android', scale)
	return {
		font: Math.fround(Math.fround(box.fontSize) * Math.fround(scale)),
		height: box.height * scale,
		baselineShift: box.baselineShift * scale,
	}
}

describe('iconLineBox', () => {
	it('keeps the font size on iOS, whose NitroUI layout grid is whole points', () => {
		expect(iconLineBox(34, 'ios', 3)).toEqual({ fontSize: 34, height: 34, baselineShift: 0 })
	})

	it.each([
		[34, 2.625, 90, 92, 1],
		[28, 2.625, 74, 76, 1],
		[18, 2.625, 48, 50, 1],
		[32, 2.625, 84, 86, 2],
		[52, 1, 52, 54, 2],
		[34, 3.5, 119, 122, 2],
	])(
		'size %d at %d draws at %d px in a %d px box, baseline %d px lower',
		(size, scale, font, height, shift) => {
			const pixels = pixelsOf(size, scale)
			expect(pixels.font).toBeCloseTo(font, 2)
			expect(pixels.font).toBeLessThanOrEqual(font)
			expect(pixels.height).toBeCloseTo(height, 6)
			expect(pixels.baselineShift).toBeCloseTo(shift, 6)
		},
	)
})
