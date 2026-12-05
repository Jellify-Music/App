import type { ListScrollEvent } from 'nitro-ui-renderer'

export type EdgeReachedOptions = {
	dataLength: number
	onStartReached?: (info: { distanceFromStart: number }) => void
	onStartReachedThreshold?: number
	onEndReached?: (info: { distanceFromEnd: number }) => void
	onEndReachedThreshold?: number
}

export const DEFAULT_EDGE_REACHED_THRESHOLD = 0.5

/**
 * Calls `onStartReached` / `onEndReached` once when the scroll position comes within
 * the threshold (a fraction of the viewport) of an edge, like LegendList. An edge fires
 * again after scrolling back out of its threshold or after the data length changes.
 */
export function createEdgeReachedTracker(getOptions: () => EdgeReachedOptions) {
	let startReachedAt: number | undefined
	let endReachedAt: number | undefined

	return ({ offset, contentLength, viewportLength }: ListScrollEvent) => {
		const options = getOptions()
		const { dataLength } = options
		if (dataLength === 0) {
			startReachedAt = undefined
			endReachedAt = undefined
			return
		}
		if (viewportLength <= 0 || contentLength <= 0) return

		const startThreshold =
			(options.onStartReachedThreshold ?? DEFAULT_EDGE_REACHED_THRESHOLD) * viewportLength
		const endThreshold =
			(options.onEndReachedThreshold ?? DEFAULT_EDGE_REACHED_THRESHOLD) * viewportLength
		const distanceFromStart = Math.max(0, offset)
		const distanceFromEnd = contentLength - offset - viewportLength
		const contentIsShorter = contentLength < viewportLength

		if (distanceFromStart > startThreshold) startReachedAt = undefined
		else if (startReachedAt !== dataLength) {
			startReachedAt = dataLength
			options.onStartReached?.({ distanceFromStart })
		}

		if (!contentIsShorter && distanceFromEnd > endThreshold) endReachedAt = undefined
		else if (endReachedAt !== dataLength) {
			endReachedAt = dataLength
			options.onEndReached?.({ distanceFromEnd })
		}
	}
}
