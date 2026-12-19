import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type { LibrarySectionListData } from '../../types'

export default async function onLetterPaginateQuery(
	selectedLetter: string,
	query: UseInfiniteQueryResult<LibrarySectionListData[], Error>,
) {
	const letter = selectedLetter.toUpperCase()
	let result: Awaited<ReturnType<typeof query.fetchNextPage>>
	do {
		result = await query.fetchNextPage()
	} while (
		!result.isFetchNextPageError &&
		!result.isError &&
		result.hasNextPage &&
		!result.data?.some((section) => section.title.toUpperCase() === letter)
	)
}
