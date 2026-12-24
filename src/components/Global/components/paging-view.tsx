import React, { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import type { ViewRef } from 'nitro-ui-renderer'
import { View } from 'unistyles'
import { usePanGesture } from '../../../hooks/gestures'
import { settleIndex } from '../../../screens/material-top-tabs/pager-math'
import {
	applyTranslateY,
	useAnimatedValue,
	type AnimatedValue,
	type Apply,
} from '../utils/Animated'
import { DRAG_ACTIVE_OFFSET_Y, SCROLL_HANDOFF_FAIL_OFFSET_Y } from '../utils/sheet'

const MEASURE_POLL_MS = 50
const PAGE_SCROLL_MS = 300

export type PagingViewRef = {
	scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void
}

const applyScrollOffset: Apply = (view, value) => applyTranslateY(view, -value)

function useBoundRef(value: AnimatedValue, apply: Apply) {
	const unbind = useRef<(() => void) | undefined>(undefined)
	return (view: ViewRef | null) => {
		unbind.current?.()
		unbind.current = view ? value.bind(view, apply) : undefined
	}
}

function frameHeight(view: ViewRef | null) {
	try {
		return view ? Math.round(view.getFrame().height) : 0
	} catch {
		return 0
	}
}

/**
 * Full-height vertical pages. A downward drag on the first page is left to the native sheet
 * around it, so it dismisses the sheet. `onPageChange` reports the page the pager settles on.
 *
 * The layout sizes the pages, so they follow a resizing sheet at once. The measured height, which
 * lags behind it, is only for scrolling.
 */
export default function PagingView({
	ref,
	onLayout,
	onPageChange,
	children,
}: {
	ref?: Ref<PagingViewRef>
	onLayout?: (height: number) => void
	onPageChange?: (page: number) => void
	children?: React.ReactNode
}): React.JSX.Element {
	const frameRef = useRef<ViewRef | null>(null)
	const [frameSize, setFrameSize] = useState(0)
	const offset = useAnimatedValue(0)
	const bindContent = useBoundRef(offset, applyScrollOffset)
	const [page, setPage] = useState(0)
	const pages = React.Children.count(children)
	const maxOffset = Math.max(0, (pages - 1) * frameSize)
	const startOffset = useRef(0)

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>
		// No per-view layout event yet: https://github.com/Jellify-Music/Re-Jellify/issues/247
		const measure = () => {
			const height = frameHeight(frameRef.current)
			setFrameSize((previous) => (previous === height ? previous : height))
			timer = setTimeout(measure, MEASURE_POLL_MS)
		}
		measure()
		return () => clearTimeout(timer)
	}, [])

	useEffect(() => {
		if (frameSize > 0) onLayout?.(frameSize)
	}, [frameSize])

	useEffect(() => {
		offset.set(Math.min(page * frameSize, maxOffset))
	}, [frameSize])

	useEffect(() => {
		onPageChange?.(page)
	}, [page])

	const scrollTo = (y: number, animated: boolean) => {
		const to = Math.min(Math.max(y, 0), maxOffset)
		if (animated) offset.timing(to, { duration: PAGE_SCROLL_MS })
		else offset.set(to)
		if (frameSize > 0) setPage(Math.round(to / frameSize))
	}

	useImperativeHandle(ref, () => ({
		scrollTo: ({ y = 0, animated = true }) => scrollTo(y, animated),
	}))

	const pan = usePanGesture({
		activeOffsetY: DRAG_ACTIVE_OFFSET_Y,
		failOffsetY: [
			page >= pages - 1 ? SCROLL_HANDOFF_FAIL_OFFSET_Y[0] : Number.NEGATIVE_INFINITY,
			page === 0 ? -SCROLL_HANDOFF_FAIL_OFFSET_Y[0] : Number.POSITIVE_INFINITY,
		],
		onActivate: () => {
			startOffset.current = offset.value
		},
		onUpdate: (e) => {
			offset.set(Math.min(Math.max(startOffset.current - e.translationY, 0), maxOffset))
		},
		onDeactivate: (e) => {
			if (frameSize <= 0) return
			const startPage = Math.round(startOffset.current / frameSize)
			const target = e.canceled
				? startPage
				: settleIndex(offset.value / frameSize, e.velocityY, startPage, pages)
			scrollTo(target * frameSize, true)
		},
	})

	return (
		<View
			ref={frameRef}
			layout={{ flex: 1, overflow: 'hidden' }}
			gestureRecognizers={pan.recognizers}>
			<View
				ref={bindContent}
				layout={{
					position: 'absolute',
					top: 0,
					left: 0,
					right: 0,
					height: `${pages * 100}%`,
				}}>
				{React.Children.map(children, (child) => (
					<View layout={{ height: `${100 / pages}%` }}>{child}</View>
				))}
			</View>
		</View>
	)
}
