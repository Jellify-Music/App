import { useState, useSyncExternalStore } from 'react'
import { useRootContext } from 'nitro-ui-renderer'

type FrameSize = { width: number; height: number }

/**
 * The size of the screen's view controller in points, from its size events (React Navigation's
 * `useFrameSize`). The returned object keeps its identity while the size is unchanged.
 */
export function useFrameSize(): FrameSize {
	const viewController = useRootContext()
	const [store] = useState(() => {
		const { width, height } = viewController.view.getFrame()
		let snapshot: FrameSize = { width, height }
		return {
			getSnapshot: () => snapshot,
			subscribe: (onChange: () => void) => {
				const subscription = viewController.addOnSizeChangedListener((size) => {
					if (size.width === snapshot.width && size.height === snapshot.height) return
					snapshot = { width: size.width, height: size.height }
					onChange()
				})
				return subscription.remove
			},
		}
	})

	return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
