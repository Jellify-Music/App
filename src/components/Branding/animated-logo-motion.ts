import { interpolateColor } from '../Global/utils/Animated/color'

export const LOGO_SIZE = 200
export const COLOR_CYCLE_MS = 10000
export const BOUNCE_MS = 1000

export const BOUNCE_STEPS = [
	{ scale: 1.2, fraction: 0.55 },
	{ scale: 0.9, fraction: 0.15 },
	{ scale: 1.1, fraction: 0.15 },
	{ scale: 1, fraction: 0.15 },
] as const

const COLOR_STOPS = [0, 0.25, 0.5, 0.75, 1]

export const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))

/** Progress of withRepeat(withTiming(1, 10 s), -1, true) after `elapsedMs`. */
export const colorProgressAt = (elapsedMs: number) => {
	const phase = (elapsedMs % (2 * COLOR_CYCLE_MS)) / COLOR_CYCLE_MS
	return easeInOutQuad(phase <= 1 ? phase : 2 - phase)
}

export const logoFill = (progress: number, primary: number, success: number, secondary: number) =>
	interpolateColor(progress, COLOR_STOPS, [primary, success, secondary, success, primary])
