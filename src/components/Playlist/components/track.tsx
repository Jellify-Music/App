import { usePlaylistContext } from '../../../providers/Playlist'
import { loadNewQueue } from '../../../player/queuing'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../../screens/types'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import type { RecycledListRenderItemInfo } from '../../Global/components/Lists/recycled-list'
import Track from '../../Global/components/Track'
import { openContextSheet } from '../../../stores/context'

export default function PlaylistTrack({
	item: track,
	index,
}: RecycledListRenderItemInfo<BaseItemDto>) {
	const { playlist, playlistTracks, editing } = usePlaylistContext()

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

	// TODO(#43): the editing row (drag handle, Track and the remove icon)
	return (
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
