import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type { JSX, RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { LibrarySectionListData, LibrarySectionListRenderItemInfo } from '../../types'
import { useTheme } from '../../../../theme'
import { closeAllSwipeableRows } from '../SwipeableRow/registery'
import AZScroller from '../AZScroller'
import JText from '../text'
import ListStickyHeader from './list-sticky-header'
import SectionList, { type SectionListRef } from './section-list'
import { View } from 'unistyles'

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
		<View style={{ flex: 1, flexDirection: 'row' }}>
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
					<View style={{ justifyContent: 'center', alignItems: 'center' }}>
						<JText fontSize='2' style={{ marginVertical: 'auto' }} color='borderColor'>
							{t('common.noItems')}
						</JText>
					</View>
				}
			/>

			<AZScroller
				query={query}
				reverseOrder={sortDescending}
				onScrollToSection={(sectionIndex) =>
					ref.current?.scrollToLocation({
						sectionIndex,
						itemIndex: 0,
						viewPosition: 0.1,
						animated: true,
					})
				}
			/>
		</View>
	)
}
