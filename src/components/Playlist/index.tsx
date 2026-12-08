import { StackActions } from '@react-navigation/core'
import { Platform } from 'nitro-ui-core'
import { useNavigation } from 'nitro-ui-navigation'
import { View, type ViewSpec } from 'nitro-ui-renderer'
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
import { ITEM_ROW_HEIGHT } from '../../configs/styling/dimensions'
import { ItemKeyExtractor } from '../../utils/parsing/key-extractor'
import { fadeIn } from '../Global/utils/Animated'
import { spaceTokens } from '../../theme/tokens'
import navigationRef from '../../screens/navigation'
import type { PlaylistProps } from '../../screens/types'

const enterFadeIn = (view: ViewSpec | null) => {
	if (view) fadeIn(view)
}

/**
 * The header-right controls of the Playlist screen: download or remove downloads, and edit.
 */
function PlaylistEditActions(): React.JSX.Element {
	const { playlist, onCancelEditing } = usePlaylistContext()

	const onDelete = () =>
		navigationRef.dispatch(
			StackActions.push('DeletePlaylist', {
				playlist,
				onDelete: navigationRef.goBack,
			}),
		)

	return (
		<View ref={enterFadeIn} layout={{ flexDirection: 'row', gap: spaceTokens['2'] }}>
			<Icon color='warning' name='delete-sweep-outline' onPress={onDelete} />
			<Icon color='neutral' name='close-circle-outline' onPress={onCancelEditing} />
		</View>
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
		<View layout={{ flexDirection: 'row', gap: spaceTokens['2'] }}>
			{playlistTracks &&
				(isDownloaded ? (
					<View key='broom' ref={enterFadeIn}>
						<Icon color='warning' name='broom' onPress={handleDeleteDownload} />
					</View>
				) : (
					<View key='download' ref={enterFadeIn}>
						<Icon
							color='success'
							name='download-circle-outline'
							onPress={handleDownload}
						/>
					</View>
				))}
		</View>
	)

	return (
		<View layout={{ flexDirection: 'row', gap: spaceTokens['2'] }}>
			{playlistTracks && !editing && downloadActions}
			{canEdit && (
				<View layout={{ flexDirection: 'row', gap: spaceTokens['2'] }}>
					{editing ? (
						<PlaylistEditActions />
					) : isUpdatingPlaylist ? (
						<Spinner color='primary' />
					) : null}
					<View ref={enterFadeIn}>
						<Icon
							name={editing ? 'floppy' : 'pencil'}
							color={editing ? 'success' : 'color'}
							onPress={handleEdit}
						/>
					</View>
				</View>
			)}
		</View>
	)
}

export default function Playlist(): React.JSX.Element {
	const playlistContext = usePlaylistContext()
	const { playlistTracks, onReorder, refetch, isPending, editing } = playlistContext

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

	const headerAboveList = editing && Platform.OS === 'ios'

	return (
		<View layout={{ flex: 1 }}>
			{/* Above the list while editing on iOS: changing a header row's height in place mis-sizes iOS cells (#455) */}
			{headerAboveList && (
				<View layout={{ flexShrink: 0 }}>
					<PlaylistTracklistHeader />
				</View>
			)}
			<ReorderableList<BaseItemDto>
				ListHeaderComponent={headerAboveList ? undefined : <PlaylistTracklistHeader />}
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
