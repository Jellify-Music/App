export const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max)

/**
 * How far `value` sits along 0..maxValue, from 0 to 1. A live stream has no duration,
 * so an empty or non-finite range is 0 rather than NaN, which native views reject.
 */
export function sliderFraction(value: number, maxValue: number) {
	if (!Number.isFinite(maxValue) || maxValue <= 0 || !Number.isFinite(value)) return 0
	return clamp(value, 0, maxValue) / maxValue
}

export function sliderPositionFromX(x: number, width: number, maxValue: number) {
	if (width <= 0 || maxValue <= 0) return 0
	return clamp((x / width) * maxValue, 0, maxValue)
}

/** Rounds to the nearest multiple of `step`, clamped to 0..maxValue; unchanged when `step` isn't positive. */
export function snapToStep(position: number, step: number | undefined, maxValue: number) {
	if (!step || step <= 0) return position
	const snapped = parseFloat((Math.round(position / step) * step).toFixed(10))
	return clamp(snapped, 0, maxValue)
}
