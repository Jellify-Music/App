import { describe, expect, it } from 'bun:test'
import { iconLineBox } from '../icon-line-box'

const pixelsOf = (size: number, scale: number) => {
	const box = iconLineBox(size, 'android', scale)
	return {
		height: box.height * scale,
		baselineShift: box.baselineShift * scale,
	}
}

describe('iconLineBox', () => {
	it('keeps the font size on iOS, whose NitroUI layout grid is whole points', () => {
		expect(iconLineBox(34, 'ios', 3)).toEqual({ height: 34, baselineShift: 0 })
	})

	it.each([
		[34, 2.625, 92, 1],
		[28, 2.625, 76, 1],
		[18, 2.625, 50, 1],
		[32, 2.625, 86, 2],
		[52, 1, 54, 2],
		[34, 3.5, 122, 2],
	])('size %d at %d sits in a %d px box, baseline %d px lower', (size, scale, height, shift) => {
		const pixels = pixelsOf(size, scale)
		expect(pixels.height).toBeCloseTo(height, 6)
		expect(pixels.baselineShift).toBeCloseTo(shift, 6)
	})
})
