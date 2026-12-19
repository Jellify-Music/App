import { describe, expect, test } from 'bun:test'
import {
	EASE_MAX_SECONDS,
	EASE_MIN_SECONDS,
	FIT_POINT,
	easeDuration,
	releasePosition,
	resisted,
	sheetPositions,
	snapPointsFor,
} from '../../../Global/utils/sheet'

describe('sheetPositions', () => {
	test('fit mode sits at the bottom of the screen and closes at the screen height', () => {
		const points = snapPointsFor([FIT_POINT], true)
		expect(points).toEqual([FIT_POINT, 0])
		expect(sheetPositions('fit', points, 800, 300)).toEqual([500, 800])
	})

	test('fit mode never exceeds the screen', () => {
		expect(sheetPositions('fit', [FIT_POINT, 0], 800, 1200)).toEqual([0, 800])
	})

	test('percent mode 85 leaves 15 percent of the screen above the sheet', () => {
		expect(sheetPositions('percent', snapPointsFor([85], true), 1000, 850)).toEqual([150, 1000])
	})

	test('unmeasured sheets report zero', () => {
		expect(sheetPositions('fit', [FIT_POINT, 0], 0, 0)).toEqual([0, 0])
	})
})

describe('resisted', () => {
	test('passes through at or below the top', () => {
		expect(resisted(300, 200)).toBe(300)
	})

	test('resists dragging above the top', () => {
		expect(resisted(196, 200)).toBe(196)
		expect(resisted(100, 200)).toBe(180)
	})
})

describe('releasePosition', () => {
	const positions = [500, 800]

	test('snaps to the nearest position', () => {
		expect(releasePosition(positions, 520, 0, 300)).toBe(0)
		expect(releasePosition(positions, 700, 0, 300)).toBe(1)
	})

	test('a fast downward flick dismisses', () => {
		expect(releasePosition(positions, 560, 3000, 300)).toBe(1)
	})

	test('a fast upward flick keeps the sheet open', () => {
		expect(releasePosition(positions, 700, -3000, 300)).toBe(0)
	})
})

describe('easeDuration', () => {
	test('takes the longest duration without speed toward the target', () => {
		expect(easeDuration(800)).toBe(EASE_MAX_SECONDS)
		expect(easeDuration(800, -500)).toBe(EASE_MAX_SECONDS)
	})

	test('starts at the release speed within the duration bounds', () => {
		expect(easeDuration(400, 2000)).toBeCloseTo((400 * 0.72) / 0.32 / 2000, 5)
		expect(easeDuration(-400, 2000)).toBeCloseTo((400 * 0.72) / 0.32 / 2000, 5)
	})

	test('clamps fast flicks and short distances to the shortest duration', () => {
		expect(easeDuration(50, 5000)).toBe(EASE_MIN_SECONDS)
	})

	test('clamps slow releases to the longest duration', () => {
		expect(easeDuration(800, 1000)).toBe(EASE_MAX_SECONDS)
	})
})
