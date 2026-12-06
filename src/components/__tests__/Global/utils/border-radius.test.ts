import { describe, expect, it } from 'bun:test'
import { clampRadius, getBorderRadius } from '../../../Global/utils/border-radius'
import { sizeTokens } from '../../../../theme/tokens'

describe('getBorderRadius', () => {
	it('uses the width for circular numeric widths', () => {
		expect(getBorderRadius(true, 120)).toBe(120)
	})

	it('rounds fully for circular percent widths', () => {
		expect(getBorderRadius(true, '100%')).toBe(186 * 25)
	})

	it('resolves circular tokens against the first token group that defines them', () => {
		expect(getBorderRadius(true, '4')).toBe(9 * 25)
		expect(getBorderRadius(true, '15')).toBe(130 * 25)
	})

	it('divides numeric widths by 25', () => {
		expect(getBorderRadius(false, 100)).toBe(4)
	})

	it('uses radius token 2 for percent widths', () => {
		expect(getBorderRadius(false, '100%')).toBe(5)
		expect(getBorderRadius(undefined, '50%')).toBe(5)
	})

	it('takes the natural log of the resolved token', () => {
		expect(getBorderRadius(false, '4')).toBeCloseTo(Math.log(9))
		expect(getBorderRadius(false, '15')).toBeCloseTo(Math.log(130))
	})
})

describe('clampRadius', () => {
	it('caps circular, elevated artwork at size 4 to half its size', () => {
		const size = sizeTokens['4']
		expect(clampRadius(getBorderRadius(true, '4'), size, size)).toBe(22)
	})

	it('caps at half the smaller side', () => {
		expect(clampRadius(1000, 80, 40)).toBe(20)
	})

	it('keeps a radius that already fits', () => {
		expect(clampRadius(5, 44, 44)).toBe(5)
	})

	it('leaves the radius alone for percentage sizes', () => {
		expect(clampRadius(4650, '100%', '100%')).toBe(4650)
	})
})
