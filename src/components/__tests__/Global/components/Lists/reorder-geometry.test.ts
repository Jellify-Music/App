import { describe, expect, test } from 'bun:test'
import {
	autoScrollDirection,
	autoScrollOffset,
	moveItem,
	reorderEvent,
	sameItems,
	shiftFor,
	slotAt,
} from '../../../../Global/components/Lists/reorder-geometry'

describe('slotAt', () => {
	test('maps a content position to a row and clamps to the ends', () => {
		expect(slotAt(0, 0, 50, 6)).toBe(0)
		expect(slotAt(149, 0, 50, 6)).toBe(2)
		expect(slotAt(150, 0, 50, 6)).toBe(3)
		expect(slotAt(-40, 0, 50, 6)).toBe(0)
		expect(slotAt(9999, 0, 50, 6)).toBe(5)
		expect(slotAt(180, 30, 50, 6)).toBe(3)
	})
})

describe('shiftFor', () => {
	test('rows between the dragged row and its slot move toward the gap', () => {
		expect([0, 1, 2, 3, 4].map((i) => shiftFor(i, 1, 3, 50))).toEqual([0, 0, -50, -50, 0])
		expect([0, 1, 2, 3, 4].map((i) => shiftFor(i, 3, 1, 50))).toEqual([0, 50, 50, 0, 0])
		expect([0, 1, 2].map((i) => shiftFor(i, 1, 1, 50))).toEqual([0, 0, 0])
	})
})

describe('auto-scroll', () => {
	test('thresholds are 10% and 90% of the viewport', () => {
		expect(autoScrollDirection(0.1)).toBe('back')
		expect(autoScrollDirection(0.11)).toBe('none')
		expect(autoScrollDirection(0.89)).toBe('none')
		expect(autoScrollDirection(0.9)).toBe('forward')
	})

	test('jumps 20% of the viewport and stops at the edges', () => {
		expect(autoScrollOffset('forward', 0, 400, 2000)).toBe(80)
		expect(autoScrollOffset('forward', 1590, 400, 2000)).toBe(1600)
		expect(autoScrollOffset('forward', 1600, 400, 2000)).toBeUndefined()
		expect(autoScrollOffset('back', 100, 400, 2000)).toBe(20)
		expect(autoScrollOffset('back', 0, 400, 2000)).toBeUndefined()
		expect(autoScrollOffset('none', 100, 400, 2000)).toBeUndefined()
	})
})

describe('reorder event', () => {
	const data = ['a', 'b', 'c', 'd', 'e']

	test('moves the item and reports the displaced item as toItem', () => {
		expect(moveItem(data, 1, 3)).toEqual(['a', 'c', 'd', 'b', 'e'])
		expect(reorderEvent(data, 1, 3)).toEqual({
			data: ['a', 'c', 'd', 'b', 'e'],
			fromIndex: 1,
			toIndex: 3,
			fromItem: 'b',
			toItem: 'c',
		})
		expect(reorderEvent(data, 3, 0)).toEqual({
			data: ['d', 'a', 'b', 'c', 'e'],
			fromIndex: 3,
			toIndex: 0,
			fromItem: 'd',
			toItem: 'c',
		})
	})

	test('sameItems compares by identity', () => {
		expect(sameItems(data, data)).toBe(true)
		expect(sameItems(data, data.slice())).toBe(true)
		expect(sameItems(data, moveItem(data, 0, 1))).toBe(false)
		expect(sameItems(data, data.slice(1))).toBe(false)
	})
})
