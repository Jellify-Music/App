import {
	persistQueryClientSave,
	type PersistQueryClientOptions,
} from '@tanstack/react-query-persist-client'
import type { OmitKeyof } from '@tanstack/react-query'

export const PERSIST_INTERVAL_MS = 1000

type SaveOptions = OmitKeyof<PersistQueryClientOptions, 'maxAge'>

const isCacheEventType = (type: string) =>
	type === 'added' || type === 'removed' || type === 'updated'

/**
 * Saves the query client like `persistQueryClientSubscribe`, but dehydrates the cache once per interval
 * instead of on every cache event: rendering a list adds a query per row, and dehydrating the whole cache
 * for each of them made every row cost more the more the cache held.
 */
export function persistQueryClientSubscribeThrottled(
	options: SaveOptions,
	save: typeof persistQueryClientSave = persistQueryClientSave,
	interval = PERSIST_INTERVAL_MS,
) {
	let lastSave = -Infinity
	let timer: ReturnType<typeof setTimeout> | undefined

	const schedule = () => {
		if (timer !== undefined) return
		timer = setTimeout(
			() => {
				timer = undefined
				lastSave = Date.now()
				save(options).catch(() => {})
			},
			Math.max(0, lastSave + interval - Date.now()),
		)
	}

	const unsubscribeQueries = options.queryClient.getQueryCache().subscribe((event) => {
		if (isCacheEventType(event.type)) schedule()
	})
	const unsubscribeMutations = options.queryClient.getMutationCache().subscribe((event) => {
		if (isCacheEventType(event.type)) schedule()
	})

	return () => {
		unsubscribeQueries()
		unsubscribeMutations()
		clearTimeout(timer)
	}
}
