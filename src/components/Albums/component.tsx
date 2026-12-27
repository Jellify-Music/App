import React, { useRef } from 'react'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import ItemRow from '../Global/components/item-row'
import type { SectionListRef } from '../Global/components/Lists/section-list'
import type { LibrarySectionListData, LibrarySectionListRenderItemInfo } from '../Global/types'
import ItemSectionList from '../Global/components/Lists/item-section-list'
import InfiniteItemList from '../Global/components/Lists/item-list'

interface AlbumsProps {
	albumsInfiniteQuery: UseInfiniteQueryResult<(BaseItemDto | LibrarySectionListData)[], Error>
	sortBy?: ItemSortBy
	sortDescending?: boolean
	/** Jumps the list to a letter with the server's index; false to page through the list instead. */
	jumpToLetter?: (letter: string) => boolean
}

export default function Albums({
	albumsInfiniteQuery,
	sortDescending,
	sortBy,
	jumpToLetter,
}: AlbumsProps): React.JSX.Element {
	const albums = albumsInfiniteQuery.data ?? []

	const sectionListRef = useRef<SectionListRef>(null)

	const objectIndexByListIndex: number[] = []
	{
		let count = 0
		for (let i = 0; i < albums.length; i++) {
			if (typeof albums[i] === 'object') {
				objectIndexByListIndex[i] = count++
			}
		}
	}

	const useSectionList =
		sortBy === ItemSortBy.Name || sortBy === ItemSortBy.SortName || sortBy === ItemSortBy.Album

	const renderItem = ({ item: album, index }: LibrarySectionListRenderItemInfo) => (
		<ItemRow item={album} testID={`album-item-${index}`} />
	)

	return useSectionList ? (
		<ItemSectionList
			ref={sectionListRef}
			renderItem={renderItem}
			query={albumsInfiniteQuery as UseInfiniteQueryResult<LibrarySectionListData[], Error>}
			sortDescending={sortDescending}
			jumpToLetter={jumpToLetter}
		/>
	) : (
		<InfiniteItemList
			infiniteQuery={albumsInfiniteQuery as UseInfiniteQueryResult<BaseItemDto[], Error>}
		/>
	)
}
