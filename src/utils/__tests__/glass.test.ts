import { describe, expect, it } from 'bun:test'
import { glassTint } from '../glass'

describe('glassTint', () => {
	it('keeps the colour and lowers its alpha', () => {
		expect(glassTint('#887BFF')).toBe(0x887bffcc)
		expect(glassTint('#4b0fd6ff')).toBe(0x4b0fd6cc)
		expect(glassTint(0x12345678)).toBe(0x123456cc)
	})
})
