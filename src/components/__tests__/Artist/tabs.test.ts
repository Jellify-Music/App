import { describe, expect, test } from 'bun:test'

const { tabOffset } = await import('../../Artist/utils')

// Five tabs of 116 on a 393 wide phone, so the bar scrolls by up to 187
describe('tabOffset', () => {
	test('stays put while the tab is in view', () => {
		expect(tabOffset(0, 0, 393, 5, 116)).toBe(0)
		expect(tabOffset(2, 0, 393, 5, 116)).toBe(0)
		expect(tabOffset(2, 100, 393, 5, 116)).toBe(100)
	})

	test('moves only as far as the tab needs', () => {
		expect(tabOffset(3, 0, 393, 5, 116)).toBe(71)
		expect(tabOffset(4, 0, 393, 5, 116)).toBe(187)
		expect(tabOffset(0, 187, 393, 5, 116)).toBe(0)
	})

	test('never scrolls a bar that fits', () => {
		expect(tabOffset(4, 0, 800, 5, 116)).toBe(0)
	})
})
