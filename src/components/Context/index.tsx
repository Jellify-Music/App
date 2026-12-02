import { BaseItemDto, BaseItemKind, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import { ScrollView, Sheet, View } from 'tamagui'
import { StackNavigation } from '../../screens/types'
import { useEffect } from 'react'
import { useAlbum, useAlbumDiscs } from '../../api/queries/album'
import { usePlaylistTracks } from '../../api/queries/playlist'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { applyHapticFeedback } from '../../utils/haptics'
import FavoriteContextMenuRow from './components/user-data'
import AddToQueueMenuRows from './components/queue'
import AddToPlaylistRow from './components/playlist/add-to-playlist-row'
import RemoveFromPlaylistRow from './components/playlist/remove-from-playlist-row'
import DeletePlaylistRow from './components/playlist/delete-playlist-row'
import DownloadMenuRow from './components/download'
import StatsMenuRow from './components/stats'
import ViewInstantMixMenuRow from './components/instant-mix'
import ViewAlbumMenuRow from './components/album'
import ArtistMenuRows from './components/artist'
import ModalHeader from '../Global/components/modal-header'
import { CONTEXT_MENU_TOP_MARGIN } from '../../configs/styling/context'
import { closeContextSheet, useContextSheet } from '../../stores/context'

interface ContextProps {
	item: BaseItemDto
	playlist?: BaseItemDto
	streamingMediaSourceInfo?: MediaSourceInfo
	downloadedMediaSourceInfo?: MediaSourceInfo
	stackNavigation?: StackNavigation
}

/**
 * Context menu sheet. Mounted alongside the player in {@link App}, and opened
 * via {@link openContextSheet}.
 */
export default function ContextSheet(): React.JSX.Element {
	const context = useContextSheet()

	return (
		<Sheet
			open={!!context}
			snapPointsMode='fit'
			modal
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={(open: boolean) => !open && closeContextSheet()}
			transition='quickLessBouncy'
		>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Handle color='primary' />
			<Sheet.Background backgroundColor='background' />
			<Sheet.Container>
				{context && (
					<ItemContext
						item={context.item}
						playlist={context.playlist}
						stackNavigation={context.navigation}
						streamingMediaSourceInfo={context.streamingMediaSourceInfo}
						downloadedMediaSourceInfo={context.downloadedMediaSourceInfo}
					/>
				)}
			</Sheet.Container>
		</Sheet>
	)
}

function ItemContext({
	item,
	playlist,
	streamingMediaSourceInfo,
	downloadedMediaSourceInfo,
	stackNavigation,
}: ContextProps): React.JSX.Element {
	const { bottom } = useSafeAreaInsets()

	const isArtist = item.Type === BaseItemKind.MusicArtist
	const isAlbum = item.Type === BaseItemKind.MusicAlbum
	const isTrack = item.Type === BaseItemKind.Audio
	const isPlaylist = item.Type === BaseItemKind.Playlist

	const { data: album } = useAlbum(
		isTrack && item.AlbumId ? ({ Id: item.AlbumId } as BaseItemDto) : ({} as BaseItemDto),
	)

	const { data: tracks } = usePlaylistTracks(item, !isPlaylist)

	const { data: discs } = useAlbumDiscs(item, isAlbum)

	const hasTracks = isTrack || (isAlbum && discs) || (isPlaylist && tracks)

	const renderAddToPlaylistRow = isTrack || isAlbum

	const renderRemoveFromPlaylistRow = isTrack && !!playlist

	const viewAlbum = isAlbum ? item : isTrack ? album : undefined

	const renderDeletePlaylistRow = isPlaylist && item.CanDelete

	const renderInstantMixRow = isTrack || isAlbum || isArtist

	const artistIds = isPlaylist
		? []
		: isArtist
			? [item.Id]
			: (item.ArtistItems?.map((artist) => artist.Id) ?? [])

	const itemTracks = (() => {
		if (isTrack) return [item]
		else if (isAlbum && discs) return discs.flatMap((data) => data.data)
		else if (isPlaylist && tracks) return tracks
		else return []
	})()

	useEffect(() => {
		applyHapticFeedback('info')
	}, [item?.Id])

	return (
		<View>
			<ModalHeader item={item} />
			<ScrollView
				gap='2'
				paddingBottom={bottom}
				paddingTop={CONTEXT_MENU_TOP_MARGIN}
				// Only bounce/scroll on iOS when the rows overflow the sheet
				alwaysBounceVertical={false}
			>
				<FavoriteContextMenuRow item={item} />

				{hasTracks && <AddToQueueMenuRows tracks={itemTracks} />}

				{renderAddToPlaylistRow && (
					<AddToPlaylistRow tracks={itemTracks} source={isAlbum ? item : undefined} />
				)}

				{renderRemoveFromPlaylistRow && playlist && (
					<RemoveFromPlaylistRow track={item} playlist={playlist} />
				)}

				{hasTracks && <DownloadMenuRow items={itemTracks} />}

				{(streamingMediaSourceInfo || downloadedMediaSourceInfo) && (
					<StatsMenuRow
						item={item}
						streamingMediaSourceInfo={streamingMediaSourceInfo}
						downloadedMediaSourceInfo={downloadedMediaSourceInfo}
					/>
				)}

				{renderInstantMixRow && <ViewInstantMixMenuRow item={item} />}

				{viewAlbum && (
					<ViewAlbumMenuRow album={viewAlbum} stackNavigation={stackNavigation} />
				)}

				{!isPlaylist && (
					<ArtistMenuRows artistIds={artistIds} stackNavigation={stackNavigation} />
				)}

				{renderDeletePlaylistRow && <DeletePlaylistRow playlist={item} />}
			</ScrollView>
		</View>
	)
}
