import { describe, expect, it } from 'bun:test'
import { isHorizontalSwipe } from '../../gestures/player'

describe('isHorizontalSwipe', () => {
	it('ignores slow short drags', () => {
		expect(isHorizontalSwipe(60, 0, 100, 0)).toBe(false)
		expect(isHorizontalSwipe(-100, 0, -300, 0)).toBe(false)
	})

	it('accepts long drags in either direction', () => {
		expect(isHorizontalSwipe(121, 0, 0, 0)).toBe(true)
		expect(isHorizontalSwipe(-121, 10, 0, 0)).toBe(true)
	})

	it('accepts flings with distance and horizontal velocity', () => {
		expect(isHorizontalSwipe(41, 0, 801, 100)).toBe(true)
		expect(isHorizontalSwipe(-41, 5, -801, 100)).toBe(true)
	})

	it('rejects flings that are slow, short or diagonal', () => {
		expect(isHorizontalSwipe(40, 0, 900, 0)).toBe(false)
		expect(isHorizontalSwipe(80, 0, 800, 0)).toBe(false)
		expect(isHorizontalSwipe(80, 0, 900, 500)).toBe(false)
	})

	it('rejects drags that are vertical enough', () => {
		expect(isHorizontalSwipe(200, 31, 0, 0)).toBe(false)
		expect(isHorizontalSwipe(100, 60, 0, 0)).toBe(false)
	})
})
