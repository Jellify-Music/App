import { Platform } from 'nitro-ui-core'

export const PAGE_ANIMATION_MS = Platform.OS === 'ios' ? 300 : 350
export const MIN_FLING_VELOCITY = 50
export const DEFAULT_INDICATOR_HEIGHT = 2
export const DEFAULT_PRESS_OPACITY = 0.3
export const PRESS_IN_MS = 0
export const PRESS_OUT_MS = 200

export const clampPosition = (position: number, count: number) =>
	Math.min(Math.max(position, 0), Math.max(count - 1, 0))

export const activeOpacity = (position: number, index: number, count: number) =>
	count > 1 ? Math.max(0, 1 - Math.abs(position - index)) : 1

export const inactiveOpacity = (position: number, index: number, count: number) =>
	count > 1 ? 1 - activeOpacity(position, index, count) : 0

/** Page the pager lands on after a drag: a fling moves one page along the drag, a slow drag snaps to the nearest. */
export function settleIndex(
	position: number,
	velocityX: number,
	startIndex: number,
	count: number,
) {
	const flung = Math.abs(velocityX) >= MIN_FLING_VELOCITY
	const target = flung
		? velocityX < 0
			? Math.ceil(position)
			: Math.floor(position)
		: Math.round(position)
	return clampPosition(Math.min(Math.max(target, startIndex - 1), startIndex + 1), count)
}

export const canDragFrom = (index: number, count: number, translationX: number) =>
	translationX < 0 ? index < count - 1 : translationX > 0 ? index > 0 : count > 1

export type IndicatorStyle = {
	height?: number
	backgroundColor?: string
	borderBottomWidth?: number
	borderBottomColor?: string
}

/** The indicator is a bar of the default height whose border grows it, as a bordered box does in React Native. */
export function resolveIndicator(style: IndicatorStyle | undefined, primary: string) {
	const height = Math.max(
		style?.height ?? DEFAULT_INDICATOR_HEIGHT,
		style?.borderBottomWidth ?? 0,
	)
	const borderColor = style?.borderBottomColor
	const color = style?.backgroundColor ?? primary
	return {
		height,
		color: (style?.borderBottomWidth ?? 0) >= height && borderColor ? borderColor : color,
	}
}
