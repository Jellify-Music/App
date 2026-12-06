export type SnapPointsMode = 'fit' | 'percent'

export type SpringPreset = { duration: number; dampingRatio: number }

/** `quickLessBouncy` {duration: 220, bounce: 0} and `medium` {duration: 300, bounce: 0.15} from `@tamagui/animation-helpers@3.3.3`; dampingRatio is 1 - bounce. */
export const SHEET_TRANSITION: SpringPreset = { duration: 0.22, dampingRatio: 1 }
export const OVERLAY_TRANSITION: SpringPreset = { duration: 0.3, dampingRatio: 0.85 }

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
