export const clamp = (value: number, min: number, max: number) =>
	Math.min(Math.max(value, min), max)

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
