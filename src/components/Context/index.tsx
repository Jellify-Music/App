import { useEffect } from 'react'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { useAlbum, useAlbumDiscs } from '../../api/queries/album'
import { usePlaylistTracks } from '../../api/queries/playlist'
import { useContextSheet, type ContextSheetParams } from '../../stores/context'
import { useLastDefined } from '../../screens/sheets'
import { useSheetBottomInset } from '../../providers/WindowSafeArea'
import { applyHapticFeedback } from '../../utils/haptics'
import SheetContent from '../Global/components/sheet-content'
import ModalHeader from '../Global/components/modal-header'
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

/**
 * Context menu sheet. A native sheet on the root stack, opened via {@link openContextSheet}.
 */
export default function ContextSheet(): React.JSX.Element {
	const context = useLastDefined(useContextSheet())

	return context ? <ItemContext {...context} /> : <></>
}

function ItemContext({
	item,
	playlist,
	streamingMediaSourceInfo,
	downloadedMediaSourceInfo,
	navigation: stackNavigation,
}: ContextSheetParams): React.JSX.Element {
	const bottom = useSheetBottomInset()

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
		<SheetContent>
			<ModalHeader item={item} />
			<ScrollView isNestedScrollingEnabled layout={{ flex: 0 }}>
				<ScrollViewContent layout={{ paddingBottom: bottom }}>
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
				</ScrollViewContent>
			</ScrollView>
		</SheetContent>
	)
}
