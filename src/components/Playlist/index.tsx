import { useNavigation } from 'nitro-ui-navigation'
import { Animated, fadeIn } from 'app-animations'
import { View } from 'nitro-ui-renderer'
import { useLayoutEffect } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import Icon from '../Global/components/icon'
import Spinner from '../Global/components/spinner'
import { useAreAllDownloaded } from '../../hooks/downloads'
import { PlaylistContext, usePlaylistContext } from '../../providers/Playlist'
import PlaylistTrack from './components/track'
import ReorderableList from '../Global/components/Lists/reorderable-list'
import type { RecycledListRenderItemInfo } from '../Global/components/Lists/recycled-list'
import { itemDraxViewProps } from '../../configs/styling/drax'
import PlaylistTracklistHeader from './components/header'
import SuggestedTracks from './components/suggested-tracks'
import { useIsAudioMuseEnabled } from '../../api/queries/plugins'
import { ITEM_ROW_HEIGHT } from '../../configs/styling/dimensions'
import { ItemKeyExtractor } from '../../utils/parsing/key-extractor'
import navigationRef from '../../screens/navigation'
import type { PlaylistProps } from '../../screens/types'
import { useConfirmDeletePlaylist } from '../../api/mutations/playlist'

/**
 * The header-right controls of the Playlist screen: download or remove downloads, and edit.
 */
function PlaylistEditActions(): React.JSX.Element {
	const { playlist, onCancelEditing } = usePlaylistContext()

	const confirmDeletePlaylist = useConfirmDeletePlaylist()

	const onDelete = () => confirmDeletePlaylist(playlist, navigationRef.goBack)

	return (
		<Animated.View {...fadeIn} layout={{ flexDirection: 'row', gap: 7 }}>
			<Icon color='warning' name='delete-sweep-outline' onPress={onDelete} />
			<Icon color='neutral' name='close-circle-outline' onPress={onCancelEditing} />
		</Animated.View>
	)
}

export function PlaylistHeaderRight(): React.JSX.Element {
	const {
		playlist,
		playlistTracks,
		playlistTrackIds,
		editing,
		setEditing,
		canEdit,
		newName,
		updatePlaylist,
		isUpdatingPlaylist,
	} = usePlaylistContext()

	const isDownloaded = useAreAllDownloaded(playlistTrackIds.current)

	// TODO(#68): useDeleteDownloads().mutate(playlistTrackIds.current), useDownloadTracks().mutate(playlistTracks) and its pending Spinner
	const handleDeleteDownload = () => {}
	const handleDownload = () => {}

	const handleEdit = () =>
		!editing
			? setEditing(true)
			: updatePlaylist({ playlist, tracks: playlistTracks ?? [], newName })

	const downloadActions = (
		<View layout={{ flexDirection: 'row', gap: 7 }}>
			{playlistTracks &&
				(isDownloaded ? (
					<Animated.View key='broom' {...fadeIn}>
						<Icon color='warning' name='broom' onPress={handleDeleteDownload} />
					</Animated.View>
				) : (
					<Animated.View key='download' {...fadeIn}>
						<Icon
							color='success'
							name='download-circle-outline'
							onPress={handleDownload}
						/>
					</Animated.View>
				))}
		</View>
	)

	return (
		<View layout={{ flexDirection: 'row', gap: 7 }}>
			{playlistTracks && !editing && downloadActions}
			{canEdit && (
				<View layout={{ flexDirection: 'row', gap: 7 }}>
					{editing ? (
						<PlaylistEditActions />
					) : isUpdatingPlaylist ? (
						<Spinner color='primary' />
					) : null}
					<Animated.View {...fadeIn}>
						<Icon
							name={editing ? 'floppy' : 'pencil'}
							color={editing ? 'success' : 'color'}
							onPress={handleEdit}
						/>
					</Animated.View>
				</View>
			)}
		</View>
	)
}

export default function Playlist(): React.JSX.Element {
	const playlistContext = usePlaylistContext()
	const { playlistTracks, onReorder, refetch, isPending, editing } = playlistContext

	const isAudioMuseEnabled = useIsAudioMuseEnabled()

	const navigation = useNavigation<PlaylistProps>()

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => (
				<PlaylistContext value={playlistContext}>
					<PlaylistHeaderRight />
				</PlaylistContext>
			),
		})
	}, [navigation, playlistContext])

	const renderItem = (info: RecycledListRenderItemInfo<BaseItemDto>) => (
		<PlaylistTrack {...info} />
	)

	const onRefresh = async () => {
		await refetch()
	}

	return (
		<View layout={{ flex: 1 }}>
			<ReorderableList<BaseItemDto>
				ListHeaderComponent={<PlaylistTracklistHeader />}
				ListFooterComponent={
					editing && isAudioMuseEnabled ? <SuggestedTracks /> : undefined
				}
				data={playlistTracks}
				itemDraxViewProps={itemDraxViewProps}
				keyExtractor={ItemKeyExtractor}
				renderItem={renderItem}
				onReorder={onReorder}
				estimatedItemSize={ITEM_ROW_HEIGHT}
				refreshControl={{ refreshing: isPending, onRefresh, pullBelowContent: false }}
			/>
		</View>
	)
}
