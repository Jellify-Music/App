import { describe, expect, mock, test } from 'bun:test'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import onLetterPaginateQuery from '../../../../Global/components/AZScroller/utils'
import type { LibrarySectionListData } from '../../../../Global/types'

type Query = UseInfiniteQueryResult<LibrarySectionListData[], Error>
type Result = {
	isFetchNextPageError: boolean
	isError: boolean
	hasNextPage: boolean
	data: LibrarySectionListData[]
}

const sections = (...titles: string[]) => titles.map((title) => ({ title, data: [] }))

const fakeQuery = (pages: Partial<Result>[]) => {
	let call = 0
	const fetchNextPage = mock(async () => {
		const page = pages[Math.min(call, pages.length - 1)]
		call += 1
		return {
			isFetchNextPageError: false,
			isError: false,
			hasNextPage: true,
			data: sections('A'),
			...page,
		}
	})
	return {
		isFetchNextPageError: false,
		isError: false,
		hasNextPage: true,
		data: sections('A'),
		fetchNextPage,
	} as unknown as Query
}

describe('onLetterPaginateQuery', () => {
	test('fetches once when there is no next page', async () => {
		const query = fakeQuery([{ hasNextPage: false }])
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(1)
	})

	test('stops when the next page fails', async () => {
		const query = fakeQuery([{ isFetchNextPageError: true }])
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(1)
	})

	test('stops when the query errors', async () => {
		const query = fakeQuery([{}, { isError: true }])
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(2)
	})

	test('stops once a fetched page contains the letter, ignoring case', async () => {
		const query = fakeQuery([{}, {}, { data: sections('A', 'M') }])
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(3)
	})

	test('stops on the last page when the letter never appears', async () => {
		const query = fakeQuery([{}, {}, { hasNextPage: false }])
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(3)
	})

	test('does not depend on the stale hook snapshot', async () => {
		const query = fakeQuery([{ data: sections('A', 'M') }])
		await onLetterPaginateQuery('m', query)
		expect(query.fetchNextPage).toHaveBeenCalledTimes(1)
	})
})
