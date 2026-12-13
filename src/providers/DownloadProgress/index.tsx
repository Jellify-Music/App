import React, {
	type PropsWithChildren,
	createContext,
	use,
	useEffect,
	useState,
	useSyncExternalStore,
} from 'react'
import { useDownloadProgress, type DownloadProgress } from 'nitro-ui-player'

export class ProgressStore {
	map: Map<string, DownloadProgress> = new Map()
	private listeners = new Set<() => void>()

	set(next: Map<string, DownloadProgress>) {
		this.map = next
		for (const listener of this.listeners) listener()
	}

	subscribe = (listener: () => void) => {
		this.listeners.add(listener)
		return () => {
			this.listeners.delete(listener)
		}
	}
}

const EmptyStore = new ProgressStore()
export const ProgressContext = createContext(EmptyStore)

/**
 * Keeps one native download-progress subscription for the whole app, so track rows read their
 * progress from here instead of each row running its own `useDownloadProgress`.
 */
export function DownloadProgressProvider({ children }: PropsWithChildren) {
	const [store] = useState(() => new ProgressStore())
	const { progressMap } = useDownloadProgress({ activeOnly: true })

	useEffect(() => {
		store.set(progressMap)
	}, [store, progressMap])

	return <ProgressContext value={store}>{children}</ProgressContext>
}

/** The active download progress of one track, or undefined when it is not downloading. */
export function useTrackDownloadProgress(trackId: string | null | undefined) {
	const store = use(ProgressContext)
	return useSyncExternalStore(store.subscribe, () =>
		trackId ? store.map.get(trackId) : undefined,
	)
}
