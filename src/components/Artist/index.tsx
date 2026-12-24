import React, { useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useArtistContext } from '../../providers/Artist'
import { useArtistTracks } from '../../api/queries/track'
import { useArtistPlaylists, useArtistPopularTracks } from '../../api/queries/better-jellify'
import { usePublicPlaylists, useUserPlaylists } from '../../api/queries/playlist'
import RecycledList from '../Global/components/Lists/recycled-list'
import Track from '../Global/components/Track'
import ItemRow from '../Global/components/item-row'
import ItemCard from '../Global/components/Card'
import HorizontalCardList from '../Global/components/horizontal-list'
import JText from '../Global/components/text'
import Icon from '../Global/components/icon'
import Button from '../Global/utils/button'
import HomeSectionHeader from '../Home/components/section-header'
import Spinner from '../Global/components/spinner'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import InternetConnectionWatcher from '../Network/internetConnectionWatcher'
import { useFrameSize } from '../../hooks/use-frame-size'
import { useTheme } from '../../theme'
import { sizableTextMetrics } from '../../theme/tokens'
import navigationRef from '../../screens/navigation'
import ArtistHero, { useHeroHeight } from './hero'
import ArtistHeroBar from './hero-bar'
import ArtistTabs, { type ArtistTab } from './tabs'
import ReleaseCard from './release-card'
import ArtistInfo from './info'
import { AlbumGridRow } from './cards'
import RankedRow from './ranked-row'
import { useArtistDetails, useArtistFavoriteTracks, useArtistMix } from './queries'
import { buildArtistRows, type ArtistRow } from './rows'

export default function Artist(): React.JSX.Element {
	const { t } = useTranslation()

	const theme = useTheme()

	const {
		artist: routeArtist,
		albums,
		featuredOn,
		similarArtists,
		fetchingAlbums,
		refresh,
	} = useArtistContext()

	const artist = useArtistDetails(routeArtist)

	const [tab, setTab] = useState<ArtistTab>('home')
	const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
	const [scrolled, setScrolled] = useState(false)

	const favoritesQuery = useArtistFavoriteTracks(routeArtist.Id!)
	const tracksQuery = useArtistTracks(routeArtist.Id!)
	const popularQuery = useArtistPopularTracks(routeArtist.Id!)
	const artistPlaylists = useArtistPlaylists(routeArtist.Id!)
	const { data: userPlaylists } = useUserPlaylists()
	const { data: publicPlaylists } = usePublicPlaylists()
	const mix = useArtistMix(routeArtist, tab === 'mix')

	const knownPlaylists = new Map(
		[...(publicPlaylists ?? []), ...(userPlaylists ?? [])].map((p) => [p.Id, p]),
	)
	const playlists = (artistPlaylists.playlists ?? []).map(
		(match): BaseItemDto =>
			knownPlaylists.get(match.Id) ?? {
				Id: match.Id,
				Name: match.Name,
				Type: 'Playlist',
				ChildCount: match.MatchCount,
			},
	)

	const rows = buildArtistRows({
		tab,
		expanded,
		favorites: favoritesQuery.data ?? [],
		popular: popularQuery.data ?? [],
		popularLoading: popularQuery.isLoading,
		tracks: (tracksQuery.data ?? []).flatMap((section) => section.data),
		albums: albums ?? [],
		featuredOn: featuredOn ?? [],
		playlists,
		similar: similarArtists ?? [],
		mix: mix.data ?? [],
	})

	const width = useFrameSize().width
	const gridSize = Math.floor((width - 10 - 2 * 3 - 3 * 4) / 3)

	const heroHeight = useHeroHeight()

	const openFavorites = () =>
		navigationRef.dispatch(StackActions.push('ArtistFavorites', { artist }))

	const openPopular = () => navigationRef.dispatch(StackActions.push('ArtistPopular', { artist }))

	const expand = (section: string) => setExpanded(new Set([...expanded, section]))

	const renderItem = ({ item: row }: { item: ArtistRow }) => {
		switch (row.type) {
			case 'header':
				return (
					<View layout={{ paddingTop: 14, paddingBottom: 6 }}>
						<HomeSectionHeader
							title={t(`artist.sections.${row.section}`, {
								name: artist.Name ?? t('placeholders.unknownArtist'),
							})}
							numberOfLines={1}
							onPress={
								row.section === 'favoriteTracks'
									? openFavorites
									: row.section === 'popular'
										? openPopular
										: row.tab
											? () => setTab(row.tab!)
											: undefined
							}
						/>
					</View>
				)
			case 'track': {
				const track = (
					<Track
						showArtwork
						track={row.track}
						index={row.index}
						tracklist={row.tracklist}
						queue={artist}
					/>
				)
				return row.rank ? <RankedRow rank={row.rank}>{track}</RankedRow> : track
			}
			case 'loading':
				return (
					<View layout={{ alignItems: 'center', padding: 20 }}>
						<Spinner color='primary' />
					</View>
				)
			case 'release':
				return <ReleaseCard album={row.album} />
			case 'albums':
				return <AlbumGridRow albums={row.albums} size={gridSize} />
			case 'more':
				return (
					<View layout={{ paddingHorizontal: 7, paddingVertical: 10 }}>
						<Button
							variant='outlined'
							opacity={0.6}
							onPress={() => expand(row.section)}>
							<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
								{t('artist.showMore')}
							</JText>
							<Icon name='chevron-down' />
						</Button>
					</View>
				)
			case 'playlist':
				return <ItemRow item={row.playlist} />
			case 'playlists':
				return (
					<HorizontalCardList
						data={row.playlists}
						renderItem={({ item }) => (
							<ItemCard
								item={item}
								caption={item.Name}
								subCaption={t('common.trackCount', { count: item.ChildCount ?? 0 })}
								captionAlign='left'
								onPress={() =>
									navigationRef.dispatch(
										StackActions.push('Playlist', { playlist: item }),
									)
								}
							/>
						)}
					/>
				)
			case 'similar':
				return (
					<HorizontalCardList
						data={row.artists}
						renderItem={({ item }) => (
							<ItemCard
								item={item}
								caption={item.Name ?? t('placeholders.unknownArtist')}
								onPress={() =>
									navigationRef.dispatch(
										StackActions.push('Artist', { artist: item }),
									)
								}
							/>
						)}
					/>
				)
			case 'info':
				return <ArtistInfo artist={artist} />
		}
	}

	const tabs: { key: ArtistTab; title: string }[] = (
		['home', 'discography', 'tracks', 'playlists', 'mix', 'info'] as const
	).map((key) => ({ key, title: t(`artist.tabs.${key}`) }))

	const loading =
		(tab === 'tracks' && tracksQuery.isPending) ||
		(tab === 'mix' && mix.isFetching) ||
		(tab === 'playlists' && artistPlaylists.isPending) ||
		((tab === 'home' || tab === 'discography') && fetchingAlbums)

	const emptyText =
		tab === 'playlists'
			? artistPlaylists.unsupported
				? t('artist.playlistsNeedPlugin')
				: artistPlaylists.isError
					? t('artist.playlistsFailed')
					: playlists.length === 0
						? t('artist.noPlaylists')
						: undefined
			: rows.length === 0
				? t('common.noItems')
				: undefined

	const footer = loading ? (
		<View layout={{ alignItems: 'center', padding: 20 }}>
			<Spinner color='primary' />
		</View>
	) : emptyText ? (
		<View layout={{ alignItems: 'center', padding: 20 }}>
			<JText fontSize='3' color='neutral' textAlign='center' {...sizableTextMetrics('3')}>
				{emptyText}
			</JText>
		</View>
	) : (
		<View layout={{ height: 16 }} />
	)

	return (
		<View layout={{ flex: 1 }}>
			<RecycledList<ArtistRow>
				testID='artist-list'
				data={rows}
				keyExtractor={(row) => `${tab}-${row.key}`}
				getItemType={(row) => row.type}
				renderItem={renderItem}
				ListHeaderComponent={
					<View>
						<ArtistHero artist={artist} />
						<InternetConnectionWatcher />
						<ArtistTabs tabs={tabs} selected={tab} onSelect={setTab} />
					</View>
				}
				ListFooterComponent={footer}
				onScroll={({ offset }) => setScrolled(offset > heroHeight - 120)}
				onScrollBeginDrag={closeAllSwipeableRows}
				onEndReached={() => {
					if (
						tab === 'tracks' &&
						tracksQuery.hasNextPage &&
						!tracksQuery.isFetchingNextPage
					)
						tracksQuery.fetchNextPage()
				}}
				refreshControl={{
					refreshing: false,
					onRefresh: () => {
						refresh()
						favoritesQuery.refetch()
						tracksQuery.refetch()
						// refetch ignores `enabled`, so ask only where the plugin is
						if (popularQuery.isEnabled) popularQuery.refetch()
						artistPlaylists.refetch()
						if (tab === 'mix') mix.refetch()
					},
					tintColor: theme.primary,
				}}
				layout={{ flex: 1 }}
			/>
			<ArtistHeroBar artist={artist} solid={scrolled} />
		</View>
	)
}
