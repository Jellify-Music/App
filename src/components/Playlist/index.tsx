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
import type { PlaylistProps } from '../../screens/types'

const enterFadeIn = (view: ViewSpec | null) => {
	if (view) fadeIn(view)
}

/**
 * The header-right controls of the Playlist screen: download or remove downloads, and edit.
 */
export function PlaylistHeaderRight(): React.JSX.Element {
	const { playlistTracks, playlistTrackIds, editing, canEdit, isUpdatingPlaylist } =
		usePlaylistContext()

	const isDownloaded = useAreAllDownloaded(playlistTrackIds.current)

	// TODO(#68): useDeleteDownloads().mutate(playlistTrackIds.current), useDownloadTracks().mutate(playlistTracks) and its pending Spinner
	const handleDeleteDownload = () => {}
	const handleDownload = () => {}

	// TODO(#43): the editing actions (delete playlist, cancel) and saving with the floppy icon
	const handleEdit = () => {}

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
					{isUpdatingPlaylist ? <Spinner color='primary' /> : null}
					<View ref={enterFadeIn}>
						<Icon name='pencil' color='color' onPress={handleEdit} />
					</View>
				</View>
			)}
		</View>
	)
}

export default function Playlist(): React.JSX.Element {
	const playlistContext = usePlaylistContext()
	const { playlistTracks, onReorder, refetch, isPending } = playlistContext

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
		<ReorderableList<BaseItemDto>
			ListHeaderComponent={<PlaylistTracklistHeader />}
			data={playlistTracks}
			itemDraxViewProps={itemDraxViewProps}
			keyExtractor={ItemKeyExtractor}
			renderItem={renderItem}
			onReorder={onReorder}
			itemHeight={ITEM_ROW_HEIGHT}
			refreshControl={{ refreshing: isPending, onRefresh }}
		/>
	)
}
