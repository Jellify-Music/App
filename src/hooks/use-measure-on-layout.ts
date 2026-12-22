import { useEffect, useInsertionEffect, useRef } from 'react'
import { useRootContext } from 'nitro-ui-renderer'

const MAX_READS = 10

/**
 * Calls `measure` once the layout of a commit is applied, on mount and after every size change of the
 * screen's view controller, standing in for `onLayout`: the renderer lays out in a microtask after the
 * commit or the size event, so reading one macrotask later sees the new frame, where the frame read on
 * mount can be the one a reused screen had before a rotation. `measure` is read again until two reads in
 * a row agree, then nothing runs until the next size change. When a parent's layout comes from state set
 * after that, pass the state as `layoutKey` to measure again once it changes. NitroUI has no per-view layout event yet:
 * https://github.com/Jellify-Music/Re-Jellify/issues/247
 */
export function useMeasureOnLayout(measure: () => number, layoutKey?: number) {
	const viewController = useRootContext()
	const latest = useRef(measure)
	useInsertionEffect(() => {
		latest.current = measure
	})

	useEffect(() => {
		let disposed = false
		let timer: ReturnType<typeof setTimeout> | undefined
		const schedule = () => {
			clearTimeout(timer)
			let previous = Number.NaN
			let reads = 0
			const read = () => {
				if (disposed) return
				const measured = latest.current()
				reads += 1
				if ((measured <= 0 || measured !== previous) && reads < MAX_READS) {
					previous = measured
					timer = setTimeout(read, 0)
				}
			}
			timer = setTimeout(read, 0)
		}
		schedule()
		const subscription = viewController.addOnSizeChangedListener(() => {
			if (!disposed) schedule()
		})
		return () => {
			disposed = true
			clearTimeout(timer)
			subscription.remove()
		}
	}, [viewController, layoutKey])
}
