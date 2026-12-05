import { describe, expect, it } from 'bun:test'
import { getTokenValue } from '../helpers'

describe('getTokenValue', () => {
	it('prefers radius, then zIndex, space and size', () => {
		expect(getTokenValue('4')).toBe(9)
		expect(getTokenValue('13')).toBe(102)
		expect(getTokenValue('20')).toBe(186)
	})

	it('resolves negative space tokens', () => {
		expect(getTokenValue('-4')).toBe(-18)
	})

	it('returns undefined for unknown tokens', () => {
		expect(getTokenValue('100%')).toBeUndefined()
	})
})
