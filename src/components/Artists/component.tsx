import React, { useRef } from 'react'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import ItemRow from '../Global/components/item-row'
import type { SectionListRef } from '../Global/components/Lists/section-list'
import type { LibrarySectionListData, LibrarySectionListRenderItemInfo } from '../Global/types'
import ItemSectionList from '../Global/components/Lists/item-section-list'

export interface ArtistsProps {
	artistsInfiniteQuery: UseInfiniteQueryResult<LibrarySectionListData[], Error>
	sortDescending?: boolean
	/** Jumps the list to a letter with the server's index; false to page through the list instead. */
	jumpToLetter?: (letter: string) => boolean
}

/**
 * @param artistsInfiniteQuery - The infinite query for artists
 * @param sortDescending - Whether the list is sorted descending
 * @param jumpToLetter - Jumps the list to a letter with the server's index, if it can
 * @returns The Artists component
 */
export default function Artists({
	artistsInfiniteQuery,
	sortDescending,
	jumpToLetter,
}: ArtistsProps): React.JSX.Element {
	const artists = artistsInfiniteQuery.data ?? []

	const sectionListRef = useRef<SectionListRef>(null)

	const objectIndexByListIndex: number[] = []
	{
		let count = 0
		for (let i = 0; i < artists.length; i++) {
			if (typeof artists[i] === 'object') {
				objectIndexByListIndex[i] = count++
			}
		}
	}

	const renderItem = ({ index, item: artist }: LibrarySectionListRenderItemInfo) => (
		<ItemRow circular item={artist} testID={`artist-item-${objectIndexByListIndex[index]}`} />
	)

	return (
		<ItemSectionList
			ref={sectionListRef}
			query={artistsInfiniteQuery}
			renderItem={renderItem}
			sortDescending={sortDescending}
			jumpToLetter={jumpToLetter}
		/>
	)
}
