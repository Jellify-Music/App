import { useInsertionEffect, useRef } from 'react'
import { AnimationCurve, type ViewSpec } from 'nitro-ui-renderer'
import { usePanGesture } from './pan'
import type { Gesture } from './types'

export type DragItemProps = {
	dragHandle: boolean
	hoverStyle: { opacity?: number; transform?: { scale: number }[] }
}

export type DragReorderOptions = {
	index: number
	count: number
	itemHeight: number
	/** Row view that moves while dragging; defaults to the view carrying the recognizers. */
	getTarget?: () => ViewSpec | undefined
	hoverStyle?: DragItemProps['hoverStyle']
	onDragStart?: () => void
	onDragEnd?: () => void
	onReorder: (from: number, to: number) => void
}

const DRAG_ANIMATION_SECONDS = 0.15

export const reorderTarget = (
	from: number,
	translationY: number,
	itemHeight: number,
	count: number,
) => Math.min(Math.max(Math.round(from + translationY / itemHeight), 0), count - 1)

const restore = (view: ViewSpec) =>
	view
		.animate(DRAG_ANIMATION_SECONDS, AnimationCurve.EaseOut, () => {
			view.setTranslation(0, 0, 0)
			view.setScale(1, 1, 1)
			view.opacity = 1
		})
		.startAnimation()

/** Drag-handle reordering for equal-height rows; apply `onReorder(from, to)` with `List.moveItem`. */
export const useDragReorder = (options: DragReorderOptions): Gesture => {
	const latest = useRef(options)
	useInsertionEffect(() => {
		latest.current = options
	})
	const delta = useRef(0)

	return usePanGesture({
		onActivate: (e) => {
			delta.current = 0
			const target = latest.current.getTarget?.() ?? e.view
			const hover = latest.current.hoverStyle
			if (target && hover) {
				const scale = hover.transform?.[0]?.scale ?? 1
				target
					.animate(DRAG_ANIMATION_SECONDS, AnimationCurve.EaseOut, () => {
						target.setScale(scale, scale, 1)
						target.opacity = hover.opacity ?? 1
					})
					.startAnimation()
			}
			latest.current.onDragStart?.()
		},
		onUpdate: (e) => {
			delta.current = e.translationY
			const target = latest.current.getTarget?.() ?? e.view
			target?.setTranslation(0, delta.current, 0)
		},
		onDeactivate: (e) => {
			const { index, count, itemHeight, getTarget, onDragEnd, onReorder } = latest.current
			const target = getTarget?.() ?? e.view
			const to = reorderTarget(index, delta.current, itemHeight, count)
			delta.current = 0
			if (target) restore(target)
			onDragEnd?.()
			if (!e.canceled && to !== index) onReorder(index, to)
		},
	})
}
