import { Platform } from 'nitro-ui-core'
import type { Transition } from 'app-animations'
import { AnimationCurve } from 'nitro-ui-renderer'

export const IOS_PAGE_ANIMATION_MS = 300
/** ViewPager2's smooth scroll takes longer per page for the first pages and flattens after three. */
export const ANDROID_PAGE_ANIMATION_MS = [0, 170, 340, 390]
const DECELERATE = [1 / 3, 2 / 3, 2 / 3, 1] as const

/** Duration and easing of a page change that moves the pager `pages` pages (fractions when settling a drag). */
export function pageAnimation(pages: number): Transition {
	if (Platform.OS === 'ios')
		return { duration: IOS_PAGE_ANIMATION_MS / 1000, curve: AnimationCurve.EaseInOut }
	const distance = Math.min(Math.abs(pages), ANDROID_PAGE_ANIMATION_MS.length - 1)
	const whole = Math.floor(distance)
	const from = ANDROID_PAGE_ANIMATION_MS[whole] ?? 0
	const to = ANDROID_PAGE_ANIMATION_MS[Math.ceil(distance)] ?? from
	const duration = Math.max(from + (to - from) * (distance - whole), 1)
	return { duration: duration / 1000, bezier: DECELERATE }
}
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
