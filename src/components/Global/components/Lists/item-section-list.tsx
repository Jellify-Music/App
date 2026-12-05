import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type { JSX, RefObject } from 'react'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { LibrarySectionListData, LibrarySectionListRenderItemInfo } from '../../types'
import { useTheme } from '../../../../theme'
import { closeAllSwipeableRows } from '../SwipeableRow/registery'
import AZScroller from '../AZScroller'
import JText from '../text'
import ListStickyHeader from './list-sticky-header'
import SectionList, { type SectionListRef } from './section-list'

interface ItemSectionListProps {
	ref: RefObject<SectionListRef | null>
	query: UseInfiniteQueryResult<LibrarySectionListData[], Error>
	renderItem: (info: LibrarySectionListRenderItemInfo) => JSX.Element
	sortDescending: boolean | undefined
}

export default function ItemSectionList({
	ref,
	query,
	renderItem,
	sortDescending,
}: ItemSectionListProps) {
	const { t } = useTranslation()

	const theme = useTheme()

	const onRefresh = () => {
		query.refetch()
	}

	return (
		<View className='flex-1 flex-row'>
			<SectionList
				ref={ref}
				sections={query.data ?? []}
				renderSectionHeader={({ section }) => (
					<ListStickyHeader text={section.title.toUpperCase()} />
				)}
				stickySectionHeadersEnabled
				renderItem={renderItem}
				refreshControl={{
					refreshing: query.isFetching,
					onRefresh,
					tintColor: theme.primary,
				}}
				onStartReached={() => {
					if (query.hasPreviousPage) query.fetchPreviousPage()
				}}
				onEndReached={() => {
					if (query.hasNextPage) query.fetchNextPage()
				}}
				onScrollBeginDrag={closeAllSwipeableRows}
				ListEmptyComponent={
					<View className='flex-1 justify-center items-center'>
						<JText fontSize='2' className='my-auto' color='borderColor'>
							{t('common.noItems')}
						</JText>
					</View>
				}
			/>

			<AZScroller query={query} reverseOrder={sortDescending} sectionListRef={ref} />
		</View>
	)
}
