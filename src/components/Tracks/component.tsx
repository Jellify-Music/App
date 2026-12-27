import React, { type RefObject, useRef } from 'react'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { useNavigation } from '@react-navigation/core'
import Track from '../Global/components/Track'
import type { Queue } from '../../services/types/queue-item'
import type { NativeStackNavigationProp, BaseStackParamList } from '../../screens/types'
import type { LibrarySectionListData, LibrarySectionListRenderItemInfo } from '../Global/types'
import type { SectionListRef } from '../Global/components/Lists/section-list'
import InfiniteItemList from '../Global/components/Lists/item-list'
import ItemSectionList from '../Global/components/Lists/item-section-list'

interface TracksProps {
	tracksInfiniteQuery: UseInfiniteQueryResult<(BaseItemDto | LibrarySectionListData)[], Error>
	trackPageParams?: RefObject<Set<string>>
	showAlphabeticalSelector?: boolean
	sortBy?: ItemSortBy
	sortDescending?: boolean
	queue: Queue
	jumpToLetter?: (letter: string) => boolean
}

export default function Tracks(props: TracksProps): React.JSX.Element {
	return props.showAlphabeticalSelector ? (
		<TracksSectionList {...props} />
	) : (
		<TracksList {...props} />
	)
}

function TracksList({ tracksInfiniteQuery }: TracksProps) {
	return (
		<InfiniteItemList
			infiniteQuery={tracksInfiniteQuery as UseInfiniteQueryResult<BaseItemDto[], Error>}
		/>
	)
}

function TracksSectionList({
	tracksInfiniteQuery,
	sortDescending,
	queue,
	jumpToLetter,
}: Omit<TracksProps, 'sortBy'>) {
	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const sectionListRef = useRef<SectionListRef>(null)

	const tracks =
		(
			tracksInfiniteQuery as UseInfiniteQueryResult<LibrarySectionListData[], Error>
		).data?.flatMap((section) => section.data) ?? []
	const trackIndices = new Map<string, number>(tracks.map((track, index) => [track.Id!, index]))

	const renderItem = ({ item: track, index }: LibrarySectionListRenderItemInfo) => {
		const trackIndex = trackIndices.get(track.Id!) ?? 0

		return (
			<Track
				navigation={navigation}
				showArtwork
				index={0}
				track={track}
				testID={`track-item-${index}`}
				tracklist={tracks.slice(trackIndex, trackIndex + 50)}
				queue={queue}
			/>
		)
	}

	return (
		<ItemSectionList
			ref={sectionListRef}
			query={tracksInfiniteQuery as UseInfiniteQueryResult<LibrarySectionListData[], Error>}
			renderItem={renderItem}
			sortDescending={sortDescending}
			jumpToLetter={jumpToLetter}
		/>
	)
}
