import { describe, expect, it } from 'bun:test'
import {
	dbToSliderValue,
	formatCompactFrequency,
	formatGainLabel,
	sliderValueToDb,
} from '../../audio/equalizer'
import { EQ_SLIDER_MAX, EQ_GAIN_MIN, EQ_GAIN_MAX } from '../../../configs/player/equalizer.config'

describe('Equalizer Mapping Module', () => {
	it('maps slider extremes and midpoint to dB', () => {
		expect(sliderValueToDb(0)).toBe(EQ_GAIN_MIN)
		expect(sliderValueToDb(EQ_SLIDER_MAX)).toBe(EQ_GAIN_MAX)
		expect(sliderValueToDb(EQ_SLIDER_MAX / 2)).toBe(0)
	})

	it('rounds slider values to whole dB steps', () => {
		expect(sliderValueToDb(13.6)).toBe(2)
		expect(sliderValueToDb(13.4)).toBe(1)
		expect(sliderValueToDb(11.6)).toBe(0)
	})

	it('clamps out-of-range slider values', () => {
		expect(sliderValueToDb(-1)).toBe(EQ_GAIN_MIN)
		expect(sliderValueToDb(EQ_SLIDER_MAX + 1)).toBe(EQ_GAIN_MAX)
	})

	it('maps dB to slider position without rounding', () => {
		expect(dbToSliderValue(EQ_GAIN_MIN)).toBe(0)
		expect(dbToSliderValue(0)).toBe(EQ_SLIDER_MAX / 2)

		// Built-in presets use fractional gains, e.g. Rock boosts 31 Hz by 4.8 dB
		expect(dbToSliderValue(4.8)).toBeCloseTo(16.8, 10)
	})

	it('clamps out-of-range gains', () => {
		expect(dbToSliderValue(EQ_GAIN_MIN - 1)).toBe(0)
		expect(dbToSliderValue(EQ_GAIN_MAX + 1)).toBe(EQ_SLIDER_MAX)
	})

	it('round-trips step-aligned gains', () => {
		for (const gainDb of [-12, -3, 0, 1, 12]) {
			expect(sliderValueToDb(dbToSliderValue(gainDb))).toBe(gainDb)
		}
	})

	it('formats gain labels', () => {
		expect(formatGainLabel(3)).toBe('+3')
		expect(formatGainLabel(-5)).toBe('-5')
		expect(formatGainLabel(12)).toBe('+12')
		expect(formatGainLabel(-12)).toBe('-12')
		expect(formatGainLabel(0)).toBe('0')
	})

	it('rounds fractional preset gains to whole dB labels', () => {
		expect(formatGainLabel(4.8)).toBe('+5')
		expect(formatGainLabel(-2.4)).toBe('-2')
	})

	it('treats negative zero and float dust as flat', () => {
		expect(formatGainLabel(-0)).toBe('0')
		expect(formatGainLabel(0.04)).toBe('0')
		expect(formatGainLabel(-0.4)).toBe('0')
		expect(sliderValueToDb(12.4)).toBe(0)
		expect(Object.is(sliderValueToDb(11.6), 0)).toBe(true)
	})

	it('formats compact frequencies', () => {
		expect(formatCompactFrequency(31)).toBe('31')
		expect(formatCompactFrequency(125)).toBe('125')
		expect(formatCompactFrequency(1000)).toBe('1k')
		expect(formatCompactFrequency(3600)).toBe('3.6k')
		expect(formatCompactFrequency(16000)).toBe('16k')
	})
})
