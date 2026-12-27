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

	// The list doesn't keep its place when rows are added above, so after an earlier page loads, scroll
	// back to the row that was at the top. Otherwise the new page's top would be on screen, ask for the
	// page before it, and so on back to the start.
	const fetchEarlierPage = () => {
		const anchorId = query.data?.find((section) => section.data.length > 0)?.data[0]?.Id
		query.fetchPreviousPage().then(({ data }) => {
			if (!anchorId || !data) return
			const sectionIndex = data.findIndex((section) =>
				section.data.some((item) => item.Id === anchorId),
			)
			if (sectionIndex === -1) return
			const itemIndex = data[sectionIndex]!.data.findIndex((item) => item.Id === anchorId)
			requestAnimationFrame(() =>
				ref.current?.scrollToLocation({
					sectionIndex,
					itemIndex,
					viewPosition: 0,
					animated: false,
				}),
			)
		})
	}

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
					if (!query.hasPreviousPage || query.isFetchingPreviousPage) return
					if (loadEarlierPages.current) fetchEarlierPage()
					else startReachedWhileHeld.current = true
				}}
				onEndReached={() => {
					if (query.hasNextPage) query.fetchNextPage()
				}}
				onScrollBeginDrag={() => {
					loadEarlierPages.current = true
					if (startReachedWhileHeld.current && query.hasPreviousPage) fetchEarlierPage()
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
