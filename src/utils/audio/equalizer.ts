import {
	EQ_SLIDER_MAX,
	EQ_GAIN_MIN,
	EQ_GAIN_STEP,
	EQ_GAIN_MAX,
} from '../../configs/player/equalizer.config'

/**
 * Converts a band slider value to a gain in decibels.
 *
 * The value is clamped to the slider range, shifted into the gain range,
 * and rounded to the nearest {@link EQ_GAIN_STEP}.
 *
 * @param value - The slider value to convert.
 * @returns The gain in decibels.
 */
export function sliderValueToDb(value: number): number {
	const clamped = Math.min(EQ_SLIDER_MAX, Math.max(0, value))

	const stepped = Math.round((clamped + EQ_GAIN_MIN) / EQ_GAIN_STEP) * EQ_GAIN_STEP

	// Normalize negative zero so labels and equality checks behave
	return stepped === 0 ? 0 : stepped
}

/**
 * Converts a gain in decibels to a band slider value.
 *
 * The gain is clamped to the gain range but deliberately not rounded,
 * so the fractional gains used by built-in presets position the slider
 * thumb accurately.
 *
 * @param gainDb - The gain in decibels to convert.
 * @returns The slider value.
 */
export function dbToSliderValue(gainDb: number): number {
	const clamped = Math.min(EQ_GAIN_MAX, Math.max(EQ_GAIN_MIN, gainDb))

	return clamped - EQ_GAIN_MIN
}

/**
 * Formats a band gain as a compact label for the narrow band columns, e.g. "+3", "-5" or "0".
 *
 * Gains are rounded to the nearest whole decibel, so the fractional gains used by
 * built-in presets fit the column too, and negative zero renders as "0".
 *
 * @param gainDb - The gain in decibels to format.
 * @returns The formatted gain label, without a unit.
 */
export function formatGainLabel(gainDb: number): string {
	const rounded = Math.round(gainDb)

	if (rounded === 0) return '0'

	return `${rounded > 0 ? '+' : ''}${rounded}`
}

/**
 * Formats a band's center frequency compactly for the narrow band columns,
 * e.g. "31", "125", "1k", "3.6k" or "16k".
 *
 * @param hz - The center frequency in hertz.
 * @returns The formatted frequency, without a unit.
 */
export function formatCompactFrequency(hz: number): string {
	if (hz < 1000) return String(Math.round(hz))

	return `${parseFloat((hz / 1000).toFixed(1))}k`
}
