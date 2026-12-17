import { expect, test } from 'bun:test'
import { reorderTarget } from '../../gestures/reorder'

test('reorderTarget rounds to the nearest row and clamps', () => {
	expect(reorderTarget(2, 0, 60, 6)).toBe(2)
	expect(reorderTarget(2, 31, 60, 6)).toBe(3)
	expect(reorderTarget(2, 29, 60, 6)).toBe(2)
	expect(reorderTarget(2, -95, 60, 6)).toBe(0)
	expect(reorderTarget(2, 1000, 60, 6)).toBe(5)
	expect(reorderTarget(2, -1000, 60, 6)).toBe(0)
})
