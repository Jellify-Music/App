import React from 'react'
import { Platform } from 'nitro-ui-core'
import type { TrackItem } from 'nitro-ui-player'
import { useCurrentIndex, usePlayQueue } from '../../stores/player/queue'
import { itemDraxViewProps } from '../../configs/styling/drax'
import { ITEM_ROW_HEIGHT, PLAYER_HORIZONTAL_INSET } from '../../configs/styling/dimensions'
import { usePlayerContext } from '../../providers/Player'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import reorderQueue from '../../player/queuing/reorder'
import ReorderableList, { type ReorderEvent } from '../Global/components/Lists/reorderable-list'
import QueuedTrack from './components/track'
import QueueListHeader from './components/header'
import { View } from 'unistyles'
import { themed } from '../../theme/styles'

const keyExtractor = (item: TrackItem) => `${item.id}`

export default function Queue(): React.JSX.Element {
	const { bottom, top } = useSafeAreaInsets()

	const { pageHeight } = usePlayerContext()

	const queue = usePlayQueue()

	const currentIndex = useCurrentIndex()

	const drawDistance = Platform.OS === 'android' ? undefined : pageHeight

	const onReorder = async ({ fromIndex, toIndex }: ReorderEvent<TrackItem>) => {
		await reorderQueue({
			fromIndex,
			toIndex,
		})
	}

	return (
		<View
			style={themed.background('background')}
			layout={{
				height: pageHeight,
				paddingTop: top,
				paddingHorizontal: PLAYER_HORIZONTAL_INSET,
			}}>
			<QueueListHeader />

			<ReorderableList<TrackItem>
				data={queue}
				keyExtractor={keyExtractor}
				renderItem={({ item }) => <QueuedTrack item={item} />}
				estimatedItemSize={ITEM_ROW_HEIGHT}
				itemDraxViewProps={itemDraxViewProps}
				onReorder={onReorder}
				initialScrollIndex={currentIndex}
				initialScrollOffset={ITEM_ROW_HEIGHT}
				drawDistance={drawDistance}
				contentPadding={{ bottom }}
				testID='queue-list'
			/>
		</View>
	)
}
