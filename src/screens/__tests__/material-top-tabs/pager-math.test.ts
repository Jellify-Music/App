import { Platform } from 'nitro-ui-core'
import { afterEach, describe, expect, test } from 'bun:test'
import { AnimationCurve } from 'nitro-ui-renderer'
import {
	MIN_FLING_VELOCITY,
	ANDROID_PAGE_ANIMATION_MS,
	IOS_PAGE_ANIMATION_MS,
	activeOpacity,
	canDragFrom,
	clampPosition,
	inactiveOpacity,
	pageAnimation,
	resolveIndicator,
	settleIndex,
} from '../../material-top-tabs/pager-math'

describe('label cross-fade', () => {
	test('active label is opaque on its own page and fades out over one page', () => {
		expect(activeOpacity(2, 2, 4)).toBe(1)
		expect(activeOpacity(2.25, 2, 4)).toBeCloseTo(0.75)
		expect(activeOpacity(3, 2, 4)).toBe(0)
		expect(activeOpacity(0, 3, 4)).toBe(0)
	})

	test('inactive label is the complement', () => {
		expect(inactiveOpacity(2, 2, 4)).toBe(0)
		expect(inactiveOpacity(2.25, 2, 4)).toBeCloseTo(0.25)
		expect(inactiveOpacity(0, 3, 4)).toBe(1)
	})

	test('a single route is always active', () => {
		expect(activeOpacity(0, 0, 1)).toBe(1)
		expect(inactiveOpacity(0, 0, 1)).toBe(0)
	})
})

describe('settleIndex', () => {
	test('a slow drag snaps to the nearest page', () => {
		expect(settleIndex(1.4, 0, 1, 4)).toBe(1)
		expect(settleIndex(1.6, 0, 1, 4)).toBe(2)
	})

	test('a fling moves one page along the drag', () => {
		expect(settleIndex(1.1, -MIN_FLING_VELOCITY, 1, 4)).toBe(2)
		expect(settleIndex(1.9, MIN_FLING_VELOCITY, 1, 4)).toBe(1)
		expect(settleIndex(0.9, MIN_FLING_VELOCITY * 4, 1, 4)).toBe(0)
	})

	test('never travels more than one page from where the drag started', () => {
		expect(settleIndex(3.5, -1000, 1, 4)).toBe(2)
		expect(settleIndex(-0.5, 1000, 1, 4)).toBe(0)
	})

	test('stays inside the routes', () => {
		expect(settleIndex(3.2, -1000, 3, 4)).toBe(3)
		expect(settleIndex(-0.2, 1000, 0, 4)).toBe(0)
	})
})

describe('canDragFrom', () => {
	test('the first page cannot be dragged towards a previous page', () => {
		expect(canDragFrom(0, 4, 10)).toBe(false)
		expect(canDragFrom(0, 4, -10)).toBe(true)
	})

	test('the last page cannot be dragged towards a next page', () => {
		expect(canDragFrom(3, 4, -10)).toBe(false)
		expect(canDragFrom(3, 4, 10)).toBe(true)
	})

	test('a single page cannot be dragged', () => {
		expect(canDragFrom(0, 1, 10)).toBe(false)
		expect(canDragFrom(0, 1, -10)).toBe(false)
	})
})

describe('clampPosition', () => {
	test('limits the position to the routes', () => {
		expect(clampPosition(-1, 4)).toBe(0)
		expect(clampPosition(2.5, 4)).toBe(2.5)
		expect(clampPosition(9, 4)).toBe(3)
	})
})

describe('resolveIndicator', () => {
	test('defaults to a two point bar in the primary colour', () => {
		expect(resolveIndicator(undefined, '#0af')).toEqual({ height: 2, color: '#0af' })
	})

	test('a bottom border taller than the bar grows it and paints it', () => {
		expect(
			resolveIndicator({ borderBottomWidth: 4, borderBottomColor: '#f00' }, '#0af'),
		).toEqual({ height: 4, color: '#f00' })
	})

	test('an explicit height and background are kept', () => {
		expect(resolveIndicator({ height: 6, backgroundColor: '#00f' }, '#0af')).toEqual({
			height: 6,
			color: '#00f',
		})
	})
})

describe('page animation', () => {
	afterEach(() => {
		Platform.OS = 'ios'
	})

	test('iOS animates every page change for as long as its pager does', () => {
		Platform.OS = 'ios'
		expect(pageAnimation(1)).toEqual({
			duration: IOS_PAGE_ANIMATION_MS / 1000,
			curve: AnimationCurve.EaseInOut,
		})
		expect(pageAnimation(3)).toEqual({
			duration: IOS_PAGE_ANIMATION_MS / 1000,
			curve: AnimationCurve.EaseInOut,
		})
	})

	test('Android takes as long as ViewPager2 for the number of pages moved', () => {
		Platform.OS = 'android'
		const [, one, two, three] = ANDROID_PAGE_ANIMATION_MS.map((ms) => ms / 1000)
		expect(pageAnimation(1).duration).toBe(one)
		expect(pageAnimation(-2).duration).toBe(two)
		expect(pageAnimation(3).duration).toBe(three)
		expect(pageAnimation(5).duration).toBe(three)
	})

	test('a partial page takes a share of one page', () => {
		Platform.OS = 'android'
		expect(pageAnimation(0.5).duration).toBe(ANDROID_PAGE_ANIMATION_MS[1]! / 2000)
		expect(pageAnimation(0).duration).toBe(0.001)
	})
})
