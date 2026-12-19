import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { View } from 'nitro-ui-renderer'
import onLetterPaginateQuery from '../../../../Global/components/AZScroller/utils'
import type { LibrarySectionListData } from '../../../../Global/types'

const pageTitles = [
	['#', 'A'],
	['B', 'C'],
	['D', 'E'],
	['F', 'G'],
]

const counters = { fetched: 0, started: false }

function Probe({ letter, onDone }: { letter: string; onDone: (fetched: number) => void }) {
	const query = useInfiniteQuery<
		LibrarySectionListData[],
		Error,
		LibrarySectionListData[],
		string[],
		number
	>({
		queryKey: ['az-scroller-harness', letter],
		initialPageParam: 0,
		queryFn: async ({ pageParam }) => {
			counters.fetched += 1
			return pageTitles[pageParam].map((title) => ({ title, data: [] }))
		},
		getNextPageParam: (_last, pages) =>
			pages.length < pageTitles.length ? pages.length : undefined,
		select: (data) => data.pages.flat(),
	})
	const ready = query.data !== undefined && !query.isFetching
	useEffect(() => {
		if (!ready || counters.started) return
		counters.started = true
		void onLetterPaginateQuery(letter, query).then(() => onDone(counters.fetched))
	}, [ready, letter, query, onDone])
	return <View />
}

describe('onLetterPaginateQuery with a live infinite query', () => {
	it('resolves when the letter is on a later page', async () => {
		counters.fetched = 0
		counters.started = false
		let done = -1
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Probe letter='e' onDone={(n) => (done = n)} />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(done).toBeGreaterThanOrEqual(0), { timeout: 5000 })
		expect(done).toBe(3)
	})

	it('resolves when the letter is not in the list', async () => {
		counters.fetched = 0
		counters.started = false
		let done = -1
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<Probe letter='z' onDone={(n) => (done = n)} />
			</QueryClientProvider>,
		)
		await waitFor(() => expect(done).toBeGreaterThanOrEqual(0), { timeout: 5000 })
		expect(done).toBe(4)
	})
})
