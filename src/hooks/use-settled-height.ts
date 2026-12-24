import { useEffect, useState, type RefObject } from 'react'
import type { ViewRef } from 'nitro-ui-renderer'
import { useMeasureOnLayout } from './use-measure-on-layout'

const SETTLE_MS = 100

/**
 * The laid out height of `view`, and whether it has stopped changing since the view mounted: an
 * iPad's sheet is as big as the screen until it is presented, so what's inside starts out too big.
 * `layoutKey` is as in {@link useMeasureOnLayout}.
 */
export default function useSettledHeight(view: RefObject<ViewRef | null>, layoutKey?: number) {
	const [height, setHeight] = useState(0)
	const [settled, setSettled] = useState(false)

	useMeasureOnLayout(() => {
		const measured = view.current?.getFrame().height ?? 0
		if (measured > 0) setHeight(measured)
		return measured
	}, layoutKey)

	useEffect(() => {
		if (settled) return
		const timer = setTimeout(() => setSettled(true), SETTLE_MS)
		return () => clearTimeout(timer)
	}, [height, settled])

	return { height, settled }
}
