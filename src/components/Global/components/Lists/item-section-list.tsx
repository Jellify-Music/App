import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import { useRef, type JSX, type RefObject } from 'react'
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
	jumpToLetter?: (letter: string) => boolean
}

export default function ItemSectionList({
	ref,
	query,
	renderItem,
	sortDescending,
	jumpToLetter,
}: ItemSectionListProps) {
	const { t } = useTranslation()

	const theme = useTheme()

	// After a letter jump the list starts mid-way. Earlier pages wait until the user drags the list, so
	// prepending them does not push the rows away from the letter that was just scrolled to.
	const loadEarlierPages = useRef(true)
	const startReachedWhileHeld = useRef(false)

	const jumpAndHoldEarlierPages = jumpToLetter
		? (letter: string) => {
				const jumped = jumpToLetter(letter)
				if (jumped) loadEarlierPages.current = false
				return jumped
			}
		: undefined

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
					if (!query.hasPreviousPage) return
					if (loadEarlierPages.current) query.fetchPreviousPage()
					else startReachedWhileHeld.current = true
				}}
				onEndReached={() => {
					if (query.hasNextPage) query.fetchNextPage()
				}}
				onScrollBeginDrag={() => {
					loadEarlierPages.current = true
					if (startReachedWhileHeld.current && query.hasPreviousPage)
						query.fetchPreviousPage()
					startReachedWhileHeld.current = false
					closeAllSwipeableRows()
				}}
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
				sectionListRef={ref}
				jumpToLetter={jumpAndHoldEarlierPages}
			/>
		</View>
	)
}
