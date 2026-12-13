export type SnapPointsMode = 'fit' | 'percent'

export type SpringPreset = { duration: number; dampingRatio: number }

/** `medium` {duration: 300, bounce: 0.15} from `@tamagui/animation-helpers@3.3.3`; dampingRatio is 1 - bounce. */
export const OVERLAY_TRANSITION: SpringPreset = { duration: 0.3, dampingRatio: 0.85 }

/**
 * Sheets move along iOS's sheet curve instead of springing (parity deviation): upstream's 0.22 s
 * spring from rest slams the sheet open and shut. The curve covers most of the distance early and
 * settles slowly.
 */
export const SHEET_CURVE: [number, number, number, number] = [0.32, 0.72, 0, 1]
export const EASE_MIN_SECONDS = 0.35
export const EASE_MAX_SECONDS = 0.5
/** Initial speed of {@link SHEET_CURVE} relative to its average speed. */
const EASE_OUT_START_SPEED = SHEET_CURVE[1] / SHEET_CURVE[0]

/**
 * Seconds for the sheet to ease out over `distance` points. A release `speed` toward the target
 * sets the duration so the sheet leaves at the finger's speed; without one it takes the longest.
 */
export const easeDuration = (distance: number, speed = 0) => {
	const span = Math.abs(distance)
	if (speed <= 0 || span === 0) return EASE_MAX_SECONDS
	const matched = (EASE_OUT_START_SPEED * span) / speed
	return Math.min(EASE_MAX_SECONDS, Math.max(EASE_MIN_SECONDS, matched))
}

export const FIT_POINT = 100

export const DRAG_ACTIVE_OFFSET_Y: [number, number] = [-10, 10]
export const DRAG_FAIL_OFFSET_X: [number, number] = [-20, 20]
export const RELEASE_PROJECTION = 0.2
export const SCROLL_HANDOFF_FAIL_OFFSET_Y: [number, number] = [-1, Number.POSITIVE_INFINITY]
export const OVERLAY_OPACITY = 0.5

export const snapPointsFor = (points: number[], dismissOnSnapToBottom: boolean) =>
	dismissOnSnapToBottom ? [...points, 0] : points

export const sheetPositions = (
	mode: SnapPointsMode,
	snapPoints: number[],
	screenSize: number,
	frameSize: number,
) => {
	if (!screenSize || !frameSize) return snapPoints.map(() => 0)
	return snapPoints.map((point) => {
		if (mode === 'fit')
			return point === 0 ? screenSize : screenSize - Math.min(screenSize, frameSize)
		const pct = Math.min(100, Math.max(0, point)) / 100
		return Math.round(screenSize - pct * screenSize)
	})
}

export const resisted = (y: number, minY: number) => {
	if (y >= minY) return y
	return minY - Math.sqrt(minY - y) * 2
}

export const releasePosition = (
	positions: number[],
	currentPosition: number,
	velocityY: number,
	frameSize: number,
) => {
	const projectedEnd = currentPosition + frameSize * (velocityY / 1000) * RELEASE_PROJECTION
	let closest = 0
	let distance = Number.POSITIVE_INFINITY
	positions.forEach((position, index) => {
		const d = Math.abs(projectedEnd - position)
		if (d < distance) {
			distance = d
			closest = index
		}
	})
	return closest
}
