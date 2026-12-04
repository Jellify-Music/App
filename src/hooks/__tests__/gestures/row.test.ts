import { describe, expect, test } from 'bun:test'
import { leftUnderlayOpacity, rightUnderlayOpacity } from '../../gestures/row'

describe('swipeable row underlay opacity', () => {
	test('left underlay fades in to 0.9 below the threshold and is opaque from it', () => {
		expect(leftUnderlayOpacity(0, 120)).toBe(0)
		expect(leftUnderlayOpacity(40, 120)).toBeCloseTo(0.45)
		expect(leftUnderlayOpacity(80, 120)).toBe(1)
		expect(leftUnderlayOpacity(120, 120)).toBe(1)
		expect(leftUnderlayOpacity(-30, 120)).toBe(0)
	})

	test('left menu progress uses its own width when below the threshold', () => {
		expect(leftUnderlayOpacity(24, 48)).toBeCloseTo(0.45)
		expect(leftUnderlayOpacity(48, 48)).toBe(1)
	})

	test('right underlay mirrors the left one', () => {
		expect(rightUnderlayOpacity(0, -120)).toBe(0)
		expect(rightUnderlayOpacity(-40, -120)).toBeCloseTo(0.45)
		expect(rightUnderlayOpacity(-80, -120)).toBe(1)
		expect(rightUnderlayOpacity(-40, -96)).toBeCloseTo(0.45)
		expect(rightUnderlayOpacity(30, -120)).toBe(0)
	})

	test('a side without actions never reveals', () => {
		expect(leftUnderlayOpacity(0, 0)).toBe(0)
		expect(rightUnderlayOpacity(0, 0)).toBe(0)
	})
})
