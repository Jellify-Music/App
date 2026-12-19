import { describe, expect, it } from 'bun:test'
import { isExplicit } from '../../audio/explicit'

describe('isExplicit', () => {
	it('is false without an item or rating', () => {
		expect(isExplicit(undefined)).toBe(false)
		expect(isExplicit({})).toBe(false)
	})

	it('matches adult ratings after normalising', () => {
		expect(isExplicit({ OfficialRating: 'R' })).toBe(true)
		expect(isExplicit({ OfficialRating: ' tv-ma ' })).toBe(true)
		expect(isExplicit({ OfficialRating: 'TV-MA-D' })).toBe(true)
		expect(isExplicit({ OfficialRating: 'x' })).toBe(true)
		expect(isExplicit({ OfficialRating: 'ao' })).toBe(true)
	})

	it('falls back to the custom rating', () => {
		expect(isExplicit({ CustomRating: 'NC-17' })).toBe(true)
	})

	it('is false for other ratings', () => {
		expect(isExplicit({ OfficialRating: 'PG' })).toBe(false)
		expect(isExplicit({ OfficialRating: 'TV-14' })).toBe(false)
	})
})
