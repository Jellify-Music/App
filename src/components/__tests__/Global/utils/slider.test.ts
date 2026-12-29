import { describe, expect, test } from 'bun:test'
import {
	clamp,
	sliderFraction,
	sliderPositionFromX,
	snapToStep,
} from '../../../Global/utils/slider'

describe('sliderPositionFromX', () => {
	test('maps a position along the track to a value', () => {
		expect(sliderPositionFromX(50, 200, 10)).toBe(2.5)
		expect(sliderPositionFromX(200, 200, 10)).toBe(10)
	})

	test('clamps positions outside the track', () => {
		expect(sliderPositionFromX(-30, 200, 10)).toBe(0)
		expect(sliderPositionFromX(260, 200, 10)).toBe(10)
	})

	test('returns 0 for an unmeasured track or an empty range', () => {
		expect(sliderPositionFromX(10, 0, 10)).toBe(0)
		expect(sliderPositionFromX(10, 200, 0)).toBe(0)
	})
})

describe('snapToStep', () => {
	test('snaps lookahead positions to integers 0..10', () => {
		expect(snapToStep(2.4, 1, 10)).toBe(2)
		expect(snapToStep(2.5, 1, 10)).toBe(3)
		expect(snapToStep(-1, 1, 10)).toBe(0)
		expect(snapToStep(11, 1, 10)).toBe(10)
	})

	test('rounds off fractional step error', () => {
		expect(snapToStep(0.31, 0.1, 1)).toBe(0.3)
	})

	test('leaves the position unchanged without a positive step', () => {
		expect(snapToStep(2.4, undefined, 10)).toBe(2.4)
		expect(snapToStep(2.4, 0, 10)).toBe(2.4)
	})
})

describe('sliderFraction', () => {
	test('maps a value to 0..1 of the range', () => {
		expect(sliderFraction(30, 120)).toBe(0.25)
		expect(sliderFraction(200, 120)).toBe(1)
		expect(sliderFraction(-5, 120)).toBe(0)
	})

	test('is 0 for a live stream with no duration', () => {
		expect(sliderFraction(12, 0)).toBe(0)
		expect(sliderFraction(12, NaN)).toBe(0)
		expect(sliderFraction(12, Infinity)).toBe(0)
		expect(sliderFraction(NaN, 120)).toBe(0)
	})
})

describe('clamp', () => {
	test('limits a value to a range', () => {
		expect(clamp(5, 0, 3)).toBe(3)
		expect(clamp(-5, 0, 3)).toBe(0)
		expect(clamp(2, 0, 3)).toBe(2)
	})
})
