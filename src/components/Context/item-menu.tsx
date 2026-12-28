import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useQueryClient } from '@tanstack/react-query'
import Compass from '@nitro-ui-vector-icons/material-design-icons/svg/compass.svg'
import AccountMusic from '@nitro-ui-vector-icons/material-design-icons/svg/account-music.svg'
import Album from '@nitro-ui-vector-icons/material-design-icons/svg/album.svg'
import Broom from '@nitro-ui-vector-icons/material-design-icons/svg/broom.svg'
import Delete from '@nitro-ui-vector-icons/material-design-icons/svg/delete.svg'
import Download from '@nitro-ui-vector-icons/material-design-icons/svg/download.svg'
import Heart from '@nitro-ui-vector-icons/material-design-icons/svg/heart.svg'
import HeartOutline from '@nitro-ui-vector-icons/material-design-icons/svg/heart-outline.svg'
import PlaylistRemove from '@nitro-ui-vector-icons/material-design-icons/svg/playlist-remove.svg'
import PlusCircleOutline from '@nitro-ui-vector-icons/material-design-icons/svg/plus-circle-outline.svg'
import {
	ContextMenu,
	Menu,
	MenuAction,
	MenuSection,
	type ContextMenuProps,
} from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { addFavoriteOptions, removeFavoriteOptions } from '../../api/mutations/favorite'
import { removeFromPlaylist } from '../../api/mutations/playlist/utils/playlists'
import { useConfirmDeletePlaylist } from '../../api/mutations/playlist'
import ListEnd from '../../assets/icons/list-end.svg'
import ListStart from '../../assets/icons/list-start.svg'
import { prefetchAlbumDiscsQuery, useAlbumDiscs } from '../../api/queries/album'
import { usePlaylistTracks } from '../../api/queries/playlist'
import { useIsFavorite } from '../../api/queries/user-data'
import { useAreAllDownloaded } from '../../hooks/downloads'
import { getItemName } from '../../utils/formatting/item-names'
import { AlbumQuery } from '../../api/queries/album/queries'
import { artistQuery } from '../../api/queries/artist/queries'
import { invalidatePlaylistTracks, prefetchPlaylistTracks } from '../../api/queries/playlist/cache'
import { QueuingType } from '../../enums/queuing-type'
import useDownloadTracks, { useDeleteDownloads } from '../../hooks/downloads/mutations'
import { addToQueue } from '../../player/queuing'
import type { StackNavigation } from '../../screens/types'
import { openAddToPlaylistSheet } from '../../stores/add-to-playlist'
import { handleError } from '../../utils/errors'
import { applyHapticFeedback } from '../../utils/haptics'
import { LoggingContext } from '../../utils/logging'
import goToScreenFromContextMenu from './utils/navigation'

type ItemMenuOptions = {
	item: BaseItemDto
	playlist?: BaseItemDto | undefined
	navigation?: StackNavigation | undefined
	isFavorite: boolean | undefined
	isDownloaded: boolean
}

/**
 * The actions for an item, as the menu of a native ContextMenu.
 *
 * Every visible row and card renders one, so it fetches nothing up front. Names come from the item, and an album's or
 * playlist's tracks load when an action needs them.
 */
export function useItemMenu({
	item,
	playlist,
	navigation,
	isFavorite,
	isDownloaded,
}: ItemMenuOptions) {
	const { t } = useTranslation()
	const queryClient = useQueryClient()
	const { mutate: download } = useDownloadTracks()
	const { mutate: removeDownloads } = useDeleteDownloads()
	const confirmDeletePlaylist = useConfirmDeletePlaylist()

	const isArtist = item.Type === BaseItemKind.MusicArtist
	const isAlbum = item.Type === BaseItemKind.MusicAlbum
	const isTrack = item.Type === BaseItemKind.Audio
	const isPlaylist = item.Type === BaseItemKind.Playlist
	const isRadio = item.Type === BaseItemKind.TvChannel
	const isGenre = item.Type === BaseItemKind.Genre || item.Type === BaseItemKind.MusicGenre
	// Artists, genres and live radio streams don't resolve to a list of tracks to queue or save
	const hasTracks = !isArtist && !isGenre && !isRadio
	const artists = isArtist ? [item] : isPlaylist || isRadio ? [] : (item.ArtistItems ?? [])

	const withTracks = async (action: (tracks: BaseItemDto[]) => unknown) => {
		const tracks = isAlbum
			? (await prefetchAlbumDiscsQuery(item))?.flatMap((disc) => disc.data)
			: isPlaylist
				? await prefetchPlaylistTracks(item)
				: [item]
		if (tracks?.length) action(tracks)
	}

	const toggleFavorite = () => {
		queryClient
			.getMutationCache()
			.build(queryClient, isFavorite ? removeFavoriteOptions : addFavoriteOptions)
			.execute({ item })
			.catch(() => {})
	}

	const removeTrack = async (from: BaseItemDto) => {
		try {
			await removeFromPlaylist([item], from)
			applyHapticFeedback('success')
			invalidatePlaylistTracks(from)
		} catch (error) {
			handleError(error, LoggingContext.Playlist, 'removeFromPlaylist')
		}
	}

	const goToAlbum = async () => {
		const album = isAlbum
			? item
			: await queryClient
					.query({
						...AlbumQuery({ Id: item.AlbumId ?? undefined }),
						staleTime: 'static',
					})
					.catch(() => undefined)
		if (!album) return
		if (navigation) navigation.navigate('Album', { album })
		else goToScreenFromContextMenu('Album', { album })
	}

	const goToArtist = async (id: string | undefined) => {
		const artist = await queryClient
			.query({ ...artistQuery(id), staleTime: 'static' })
			.catch(() => undefined)
		if (!artist) return
		if (navigation) navigation.navigate('Artist', { artist })
		else goToScreenFromContextMenu('Artist', { artist })
	}

	return (
		<Menu>
			<MenuAction icon={isFavorite ? Heart : HeartOutline} onPress={toggleFavorite}>
				{t(isFavorite ? 'context.removeFromFavorites' : 'context.addToFavorites')}
			</MenuAction>
			{hasTracks && (
				<MenuSection>
					<MenuAction
						icon={ListStart}
						onPress={() =>
							withTracks((tracks) =>
								addToQueue({ tracks, queuingType: QueuingType.PlayNext }),
							)
						}>
						{t('context.playNext')}
					</MenuAction>
					<MenuAction
						icon={ListEnd}
						onPress={() =>
							withTracks((tracks) =>
								addToQueue({ tracks, queuingType: QueuingType.PlayLater }),
							)
						}>
						{t('context.playLater')}
					</MenuAction>
				</MenuSection>
			)}
			{hasTracks && (
				<MenuSection>
					{!isPlaylist && (
						<MenuAction
							icon={PlusCircleOutline}
							onPress={() =>
								withTracks((tracks) =>
									openAddToPlaylistSheet({
										tracks,
										source: isAlbum ? item : undefined,
									}),
								)
							}>
							{t('context.addToPlaylist')}
						</MenuAction>
					)}
					{isTrack && playlist && (
						<MenuAction
							destructive
							icon={PlaylistRemove}
							onPress={() => removeTrack(playlist)}>
							{t('context.removeFromPlaylist')}
						</MenuAction>
					)}
					{isDownloaded ? (
						<MenuAction
							destructive
							icon={Broom}
							onPress={() =>
								withTracks((tracks) => removeDownloads(tracks.map(({ Id }) => Id!)))
							}>
							{t('context.removeDownload')}
						</MenuAction>
					) : (
						<MenuAction icon={Download} onPress={() => withTracks(download)}>
							{t('context.download')}
						</MenuAction>
					)}
				</MenuSection>
			)}
			<MenuSection>
				{!isPlaylist && !isRadio && (
					<MenuAction
						icon={Compass}
						onPress={() => goToScreenFromContextMenu('InstantMix', { item })}>
						{t('context.goToMix')}
					</MenuAction>
				)}
				{(isAlbum || (item.AlbumId && item.Album)) && (
					<MenuAction icon={Album} onPress={goToAlbum}>
						{t('context.goTo', { name: isAlbum ? getItemName(item) : item.Album })}
					</MenuAction>
				)}
				{artists.map((artist) => (
					<MenuAction
						key={artist.Id}
						icon={AccountMusic}
						onPress={() => goToArtist(artist.Id)}>
						{t('context.goTo', { name: artist.Name ?? '' })}
					</MenuAction>
				))}
				{isPlaylist && item.CanDelete && (
					<MenuAction
						destructive
						icon={Delete}
						onPress={() => confirmDeletePlaylist(item)}>
						{t('context.deletePlaylist')}
					</MenuAction>
				)}
			</MenuSection>
		</Menu>
	)
}

type ItemContextMenuProps = Omit<ContextMenuProps, 'menu'> & { item: BaseItemDto }

/** Opens the item's menu from its children. */
export default function ItemContextMenu({ item, ...props }: ItemContextMenuProps) {
	const { data: isFavorite } = useIsFavorite(item)
	// Only what is already cached: pressing an item warms its tracks
	const { data: discs } = useAlbumDiscs(item, false)
	const { data: playlistTracks } = usePlaylistTracks(item, true)
	const tracks =
		item.Type === BaseItemKind.Audio
			? [item]
			: (discs?.flatMap((disc) => disc.data) ?? playlistTracks ?? [])
	const areAllDownloaded = useAreAllDownloaded(tracks.map(({ Id }) => Id))

	const menu = useItemMenu({
		item,
		isFavorite,
		isDownloaded: tracks.length > 0 && areAllDownloaded,
	})

	return <ContextMenu {...props} menu={menu} />
}
