import { QueryAges } from '../../../constants/durations'

/**
 * The query key part for a list that a letter jump started at a later page. The list from the top
 * keeps its usual key, so its cache and saved copy are the same as without the plugin.
 */
export const startPageKey = (startPage: number) => (startPage ? [`start:${startPage}`] : [])

/** Whether two query keys are for the same list, starting at different pages. */
export function sameListOtherStart(a: readonly unknown[], b: readonly unknown[]) {
	const withoutStart = (key: readonly unknown[]) =>
		JSON.stringify(
			key.filter((part) => !(typeof part === 'string' && part.startsWith('start:'))),
		)
	return withoutStart(a) === withoutStart(b)
}

/**
 * The infinite query options that start a list at a letter jump's page. Earlier pages load when
 * scrolling up. While a jump loads its page the list keeps showing, but not while a new sort or
 * filter loads. Each jump is its own query: it goes soon after the list moves on, and is never saved
 * to disk.
 */
export function startPageOptions(startPage: number, queryKey: readonly unknown[]) {
	return {
		initialPageParam: startPage,
		placeholderData: <T>(
			previous: T | undefined,
			previousQuery?: { queryKey: readonly unknown[] },
		) =>
			previousQuery && sameListOtherStart(previousQuery.queryKey, queryKey)
				? previous
				: undefined,
		...(startPage > 0 ? { gcTime: QueryAges.OneHour / 4, meta: { persist: false } } : {}),
	}
}
