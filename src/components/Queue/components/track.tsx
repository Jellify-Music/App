import React from 'react'
import { View } from 'nitro-ui-renderer'
import type { TrackItem } from 'nitro-ui-player'
import { skip } from '../../../player/controls'
import { removeItemFromQueue } from '../../../player/queuing'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { useTapGesture } from '../../../hooks/gestures'
import { ITEM_ROW_HEIGHT } from '../../../configs/styling/dimensions'
import { spaceTokens } from '../../../theme/tokens'
import { IconGlyph } from '../../Global/components/icon'
import { textColorClass } from '../../../theme/classes'
import { getFontSize } from '../../../theme/helpers'
import Track from '../../Global/components/Track'
import { ReorderHandle } from '../../Global/components/Lists/reorderable-list'

interface QueuedTrackProps {
	item: TrackItem
}

const HANDLE_HIT_SLOP = 20

export default function QueuedTrack({ item }: QueuedTrackProps): React.JSX.Element | null {
	const track = getTrackDto(item)

	const { queueRef, queue } = usePlayerQueueStore()

	const queueIndex = queue.findIndex((queueItem) => queueItem.id === item.id)

	const removePress = useTapGesture({
		onFinalize: (event) => {
			if (!event.canceled && queueIndex >= 0) void removeItemFromQueue(queueIndex)
		},
	})

	if (!track) return null

	return (
		<View
			className='bg-background'
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				paddingHorizontal: spaceTokens['2'],
				height: ITEM_ROW_HEIGHT,
			}}>
			<ReorderHandle hitSlop={HANDLE_HIT_SLOP} layout={{ marginRight: spaceTokens['2'] }}>
				<IconGlyph
					name='drag-horizontal-variant'
					size={getFontSize('7')}
					className={textColorClass.color}
				/>
			</ReorderHandle>

			<View layout={{ flex: 1 }}>
				<Track
					queue={queueRef ?? 'Recently Played'}
					track={track}
					index={queueIndex}
					showArtwork
					testID={`queue-item-${queueIndex}`}
					isNested
					editing
					onPress={() => {
						if (queueIndex >= 0) void skip(queueIndex)
					}}
				/>
			</View>

			<View
				layout={{ marginLeft: spaceTokens['2'], flexShrink: 1 }}
				gestureRecognizers={removePress.recognizers}>
				<IconGlyph
					name='minus-circle-outline'
					size={getFontSize('6')}
					className={textColorClass.warning}
				/>
			</View>
		</View>
	)
}
