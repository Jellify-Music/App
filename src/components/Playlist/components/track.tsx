import { usePlaylistContext } from '../../../providers/Playlist'
import { loadNewQueue } from '../../../player/queuing'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../../screens/types'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import type { RecycledListRenderItemInfo } from '../../Global/components/Lists/recycled-list'
import { View } from 'nitro-ui-renderer'
import Track from '../../Global/components/Track'
import { IconGlyph } from '../../Global/components/icon'
import { ReorderHandle } from '../../Global/components/Lists/reorderable-list'
import { openContextSheet } from '../../../stores/context'
import { useTapGesture } from '../../../hooks/gestures'
import { ITEM_ROW_HEIGHT } from '../../../configs/styling/dimensions'
import { textColorClass } from '../../../theme/classes'
import { getFontSize } from '../../../theme/helpers'
import { spaceTokens } from '../../../theme/tokens'

const HANDLE_HIT_SLOP = 20

export default function PlaylistTrack({
	item: track,
	index,
}: RecycledListRenderItemInfo<BaseItemDto>) {
	const { playlist, playlistTracks, onRemoveTrack, editing } = usePlaylistContext()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const handlePress = async () => {
		await loadNewQueue({
			track,
			tracklist: playlistTracks ?? [],
			index,
			queue: playlist,
			startPlayback: true,
		})
	}

	const onLongPress = () =>
		openContextSheet({
			item: track,
			navigation,
			playlist,
		})

	const removePress = useTapGesture({
		onFinalize: (event) => {
			if (!event.canceled) onRemoveTrack(track)
		},
	})

	return editing ? (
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
					onPress={handlePress}
					onLongPress={onLongPress}
					navigation={navigation}
					track={track}
					tracklist={playlistTracks ?? []}
					index={index}
					queue={playlist}
					playlist={playlist}
					showArtwork
					editing={editing}
				/>
			</View>

			<View
				layout={{ marginLeft: spaceTokens['2'], flexShrink: 1 }}
				gestureRecognizers={removePress.recognizers}>
				<IconGlyph
					name='minus-circle-outline'
					size={getFontSize('7')}
					className={textColorClass.warning}
				/>
			</View>
		</View>
	) : (
		<Track
			onPress={handlePress}
			onLongPress={onLongPress}
			navigation={navigation}
			track={track}
			tracklist={playlistTracks ?? []}
			index={index}
			queue={playlist}
			playlist={playlist}
			showArtwork
			editing={editing}
			testID={`playlist-track-${index}`}
		/>
	)
}
