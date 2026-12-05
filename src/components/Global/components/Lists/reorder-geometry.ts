import {
	defaultAutoScrollBackThreshold,
	defaultAutoScrollForwardThreshold,
	defaultAutoScrollJumpRatio,
} from './reorder-params'

export type AutoScrollDirection = 'none' | 'back' | 'forward'

export type ReorderEvent<T> = {
	data: T[]
	fromIndex: number
	toIndex: number
	fromItem: T
	toItem: T
}

export const clampSlot = (slot: number, count: number) => Math.min(Math.max(slot, 0), count - 1)

/** Slot under a content y position for rows of equal height starting at `firstTop`. */
export const slotAt = (contentY: number, firstTop: number, itemHeight: number, count: number) =>
	clampSlot(Math.floor((contentY - firstTop) / itemHeight), count)

/** How far row `index` moves while the row at `from` is held over `slot`. */
export const shiftFor = (index: number, from: number, slot: number, itemHeight: number) => {
	if (index === from) return 0
	if (slot > from && index > from && index <= slot) return -itemHeight
	if (slot < from && index >= slot && index < from) return itemHeight
	return 0
}

export const autoScrollDirection = (
	ratio: number,
	back = defaultAutoScrollBackThreshold,
	forward = defaultAutoScrollForwardThreshold,
): AutoScrollDirection => (ratio >= forward ? 'forward' : ratio <= back ? 'back' : 'none')

/** Next offset of an auto-scroll jump, or undefined at the edge. */
export const autoScrollOffset = (
	direction: AutoScrollDirection,
	offset: number,
	viewportLength: number,
	contentLength: number,
	jumpRatio = defaultAutoScrollJumpRatio,
) => {
	const jump = viewportLength * jumpRatio
	if (direction === 'forward') {
		const max = contentLength - viewportLength
		return offset < max ? Math.min(offset + jump, max) : undefined
	}
	if (direction === 'back') return offset > 0 ? Math.max(offset - jump, 0) : undefined
	return undefined
}

export const moveItem = <T>(data: readonly T[], from: number, to: number) => {
	const next = data.slice()
	const [moved] = next.splice(from, 1)
	next.splice(to, 0, moved as T)
	return next
}

/** The event drax reports on drop: `toItem` is the item displaced into the dragged row's old slot. */
export const reorderEvent = <T>(data: readonly T[], from: number, to: number): ReorderEvent<T> => ({
	data: moveItem(data, from, to),
	fromIndex: from,
	toIndex: to,
	fromItem: data[from] as T,
	toItem: data[to > from ? from + 1 : from - 1] as T,
})

export const sameItems = <T>(before: readonly T[], after: readonly T[]) =>
	before === after ||
	(before.length === after.length && before.every((item, index) => item === after[index]))
