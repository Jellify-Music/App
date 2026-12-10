import { usePlaylistContext } from '../../../providers/Playlist'
import { loadNewQueue } from '../../../player/queuing'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../../screens/types'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import type { RecycledListRenderItemInfo } from '../../Global/components/Lists/recycled-list'
import Track from '../../Global/components/Track'
import Icon, { ICON_HIT_SLOP, IconGlyph } from '../../Global/components/icon'
import { ReorderHandle } from '../../Global/components/Lists/reorderable-list'
import { openContextSheet } from '../../../stores/context'
import { getFontSize } from '../../../theme/helpers'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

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

	const onRemove = () => onRemoveTrack(track)

	return editing ? (
		<View
			style={themed.background('background')}
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				paddingHorizontal: 7,
			}}>
			<ReorderHandle hitSlop={HANDLE_HIT_SLOP} layout={{ marginRight: 7 }}>
				<IconGlyph name='drag-horizontal-variant' size={getFontSize('7')} color='color' />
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

			<Icon
				size='7'
				name='minus-circle-outline'
				color='warning'
				onPress={onRemove}
				layout={{ marginLeft: 7 - ICON_HIT_SLOP, flexShrink: 1 }}
			/>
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
