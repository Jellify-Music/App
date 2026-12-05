import { describe, expect, mock, test } from 'bun:test'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import onLetterPaginateQuery from '../../../../Global/components/AZScroller/utils'
import type { LibrarySectionListData } from '../../../../Global/types'

type Query = UseInfiniteQueryResult<LibrarySectionListData[], Error>

type QueryState = {
	isFetchNextPageError: boolean
	isError: boolean
	hasNextPage: boolean
	data: LibrarySectionListData[]
	fetchNextPage: Query['fetchNextPage']
}

const sections = (...titles: string[]) => titles.map((title) => ({ title, data: [] }))

const fakeQuery = (state: Partial<QueryState>, onFetch?: (query: QueryState) => void) => {
	const query: QueryState = {
		isFetchNextPageError: false,
		isError: false,
		hasNextPage: true,
		data: sections('A'),
		fetchNextPage: mock(async () => {
			onFetch?.(query)
			return query as unknown as Awaited<ReturnType<Query['fetchNextPage']>>
		}),
		...state,
	}
	return query as unknown as Query
}

describe('onLetterPaginateQuery', () => {
	test('fetches once when there is no next page', async () => {
		const query = fakeQuery({ hasNextPage: false })
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(1)
	})

	test('stops when the next page fails', async () => {
		const query = fakeQuery({}, (q) => {
			q.isFetchNextPageError = true
		})
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(1)
	})

	test('stops when the query errors', async () => {
		let calls = 0
		const query = fakeQuery({}, (q) => {
			calls += 1
			if (calls === 2) q.isError = true
		})
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(2)
	})

	test('stops once a section title equals the letter', async () => {
		let calls = 0
		const query = fakeQuery({}, (q) => {
			calls += 1
			q.data = calls === 3 ? sections('A', 'm') : sections('A')
		})
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(3)
	})

	test('pages until the last page when titles differ in case from the letter', async () => {
		let calls = 0
		const query = fakeQuery({ data: sections('A', 'M') }, (q) => {
			calls += 1
			if (calls === 4) q.hasNextPage = false
		})
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(4)
	})
})
