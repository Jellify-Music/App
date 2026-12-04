import { describe, expect, test } from 'bun:test'
import {
	BOUNCE_MS,
	BOUNCE_STEPS,
	colorProgressAt,
	COLOR_CYCLE_MS,
	easeInOutQuad,
	logoFill,
} from '../../Branding/animated-logo-motion'

const PRIMARY = 0x887bffff
const SUCCESS = 0x57e9c9ff
const SECONDARY = 0x4b7dd7ff

describe('bounce', () => {
	test('steps follow reanimated BounceIn and fill the duration', () => {
		expect(BOUNCE_STEPS.map((step) => step.scale)).toEqual([1.2, 0.9, 1.1, 1])
		expect(
			BOUNCE_STEPS.reduce((total, step) => total + step.fraction * BOUNCE_MS, 0),
		).toBeCloseTo(BOUNCE_MS)
	})
})

describe('colour cycle', () => {
	test('easeInOutQuad', () => {
		expect(easeInOutQuad(0)).toBe(0)
		expect(easeInOutQuad(0.25)).toBeCloseTo(0.125)
		expect(easeInOutQuad(0.5)).toBe(0.5)
		expect(easeInOutQuad(1)).toBe(1)
	})

	test('progress runs up in 10 s and back down in the next 10 s', () => {
		expect(colorProgressAt(0)).toBe(0)
		expect(colorProgressAt(COLOR_CYCLE_MS / 2)).toBeCloseTo(0.5)
		expect(colorProgressAt(COLOR_CYCLE_MS)).toBe(1)
		expect(colorProgressAt(COLOR_CYCLE_MS * 1.5)).toBeCloseTo(0.5)
		expect(colorProgressAt(COLOR_CYCLE_MS * 2)).toBe(0)
		expect(colorProgressAt(COLOR_CYCLE_MS * 2.25)).toBeCloseTo(0.125)
	})

	test('fill passes primary, success, secondary, success, primary', () => {
		expect(logoFill(0, PRIMARY, SUCCESS, SECONDARY)).toBe(PRIMARY)
		expect(logoFill(0.25, PRIMARY, SUCCESS, SECONDARY)).toBe(SUCCESS)
		expect(logoFill(0.5, PRIMARY, SUCCESS, SECONDARY)).toBe(SECONDARY)
		expect(logoFill(0.75, PRIMARY, SUCCESS, SECONDARY)).toBe(SUCCESS)
		expect(logoFill(1, PRIMARY, SUCCESS, SECONDARY)).toBe(PRIMARY)
	})
})
