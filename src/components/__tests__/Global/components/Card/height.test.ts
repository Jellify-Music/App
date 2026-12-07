import { describe, expect, it } from 'bun:test'
import { itemCardHeight } from '../../../../Global/components/Card/height'

const line = 67 / 3

describe('itemCardHeight (iOS @3x)', () => {
	it('adds the top padding to the artwork without a caption', () => {
		expect(itemCardHeight({})).toBe(111)
		expect(itemCardHeight({ size: '8', subCaption: 'Genre' })).toBe(91)
	})

	it('adds the caption line and the subcaption line, each a whole number of pixels', () => {
		expect(itemCardHeight({ caption: 'Name', subCaption: 'Genre' })).toBeCloseTo(113 + 2 * line)
		expect(itemCardHeight({ size: '8', caption: 'Name', subCaption: 'Genre' })).toBeCloseTo(
			93 + 2 * line,
		)
		expect(itemCardHeight({ size: '12', caption: 'Name', subCaption: 'Genre' })).toBeCloseTo(
			153 + 2 * line,
		)
	})

	it('adds the spacer instead of an empty subcaption', () => {
		expect(itemCardHeight({ caption: 'Name' })).toBeCloseTo(113 + line + 18)
		expect(itemCardHeight({ caption: 'Name', subCaption: '' })).toBeCloseTo(113 + line + 18)
		expect(itemCardHeight({ size: '8', caption: 'Name', subCaption: null })).toBeCloseTo(
			93 + line + 18,
		)
	})
})
