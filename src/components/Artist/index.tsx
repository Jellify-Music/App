import React, { useEffect, useRef, useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { useSafeAreaInsets, View, type ViewRef } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import { useArtistContext } from '../../providers/Artist'
import { useArtistTracks } from '../../api/queries/track'
import { useArtistPlaylists, useArtistPopularTracks } from '../../api/queries/better-jellify'
import { usePublicPlaylists, useUserPlaylists } from '../../api/queries/playlist'
import RecycledList, { type RecycledListRef } from '../Global/components/Lists/recycled-list'
import { AZ_SCROLLER_WIDTH } from '../Global/components/AZScroller'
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
import ArtistHeroBar, { HERO_BAR_HEIGHT } from './hero-bar'
import ArtistLetterScroller, { type LetterScrollerRef } from './letter-scroller'
import ArtistTabs, { ARTIST_TABS_HEIGHT, type ArtistTab } from './tabs'
import ReleaseCard from './release-card'
import ArtistInfo from './info'
import { albumCard, AlbumGridRow } from './cards'
import RankedRow from './ranked-row'
import { useArtistDetails, useArtistFavoriteTracks } from './queries'
import { buildArtistRows, type ArtistRow, type ArtistSection } from './rows'
import { sectionStart, trackHeader } from './utils'
import { useArtistPageSettingsStore } from '../../stores/settings/artist-page'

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

	const settings = useArtistPageSettingsStore()

	const [tab, setTab] = useState<ArtistTab>(settings.defaultTab)
	const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
	const [scrolled, setScrolled] = useState(false)

	const favoritesQuery = useArtistFavoriteTracks(routeArtist.Id!)
	const tracksQuery = useArtistTracks(routeArtist.Id!)
	const popularQuery = useArtistPopularTracks(
		routeArtist.Id!,
		!settings.hiddenSections.includes('popular'),
	)
	const artistPlaylists = useArtistPlaylists(routeArtist.Id!)
	const { data: userPlaylists } = useUserPlaylists()
	const { data: publicPlaylists } = usePublicPlaylists()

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
		settings,
		expanded,
		favorites: favoritesQuery.data ?? [],
		popular: popularQuery.data ?? [],
		popularLoading: popularQuery.isLoading,
		tracks: (tracksQuery.data ?? []).flatMap((section) => section.data),
		albums: albums ?? [],
		featuredOn: featuredOn ?? [],
		playlists,
		similar: similarArtists ?? [],
	})

	const width = useFrameSize().width
	const gridSize = Math.floor((width - 10 - 2 * 3 - 3 * 4) / 3)

	const openFavorites = () =>
		navigationRef.dispatch(StackActions.push('ArtistFavorites', { artist }))

	const openPopular = () => navigationRef.dispatch(StackActions.push('ArtistPopular', { artist }))

	const heroHeight = useHeroHeight()
	const barHeight = useSafeAreaInsets().top + HERO_BAR_HEIGHT

	const list = useRef<RecycledListRef>(null)
	const letterScroller = useRef<LetterScrollerRef>(null)

	const page = useRef<ViewRef>(null)
	const header = useRef<ViewRef>(null)
	const headerPosition = useRef({ y: 0, bottom: heroHeight + ARTIST_TABS_HEIGHT })
	// Set when the app scrolls down the list itself, which can recycle the header unmoved
	const jumped = useRef(false)

	const jumpTo = (index: number) => {
		jumped.current = true
		list.current?.scrollToIndex({ index, viewOffset: barHeight })
	}

	const followHeader = () => {
		if (!header.current || !page.current) return
		const { y, height } = header.current.getFrameInWindow()
		const top = y - page.current.getFrameInWindow().y
		// Views that haven't been laid out measure as NaN
		if (!Number.isFinite(top) || !Number.isFinite(height)) return
		headerPosition.current = trackHeader(
			headerPosition.current,
			{ y: top, height },
			jumped.current,
		)
		jumped.current = false

		const { bottom } = headerPosition.current
		setScrolled(bottom < ARTIST_TABS_HEIGHT + 120)
		// How far it has moved, so that a measurement from before the insets arrived doesn't stick
		letterScroller.current?.setOffset(bottom === 0 ? height : -headerPosition.current.y)
	}

	// A section that has just been cut down, to be scrolled back to
	const collapsed = useRef<ArtistSection>(undefined)

	const toggleSection = (section: ArtistSection) => {
		const next = new Set(expanded)
		if (!next.delete(section)) next.add(section)
		else collapsed.current = section
		setExpanded(next)
	}

	// The button sits below everything it hides, so go back to the section it belongs to
	useEffect(() => {
		const section = collapsed.current
		if (!section) return
		collapsed.current = undefined
		const index = rows.findIndex((row) => row.key === `header-${section}`)
		if (index === -1) return
		jumped.current = true
		list.current?.scrollToIndex({ index, viewOffset: barHeight })
	}, [rows, barHeight])

	// A section's arrow is well down the page, so its tab opens at the top, under the bar. Scrolled
	// after the tab's rows are in.
	const [arrowed, setArrowed] = useState(0)

	const openTab = (next: ArtistTab) => {
		setTab(next)
		setArrowed((count) => count + 1)
	}

	useEffect(() => {
		if (arrowed === 0) return
		jumped.current = true
		// Row -1 is the header: leave only its tabs showing below the bar
		list.current?.scrollToIndex({
			index: -1,
			viewOffset: barHeight - heroHeight,
			animated: false,
		})
	}, [arrowed])

	const scrollToLetterSection = (sectionIndex: number) =>
		jumpTo(sectionStart(tracksQuery.data ?? [], sectionIndex))

	// The padding is on an outer view, so the spinner's own row is as tall as the spinner
	const loadingRow = (
		<View layout={{ paddingVertical: 20 }}>
			<View layout={{ alignItems: 'center' }}>
				<Spinner color='primary' />
			</View>
		</View>
	)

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
											? () => openTab(row.tab!)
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
				// Room for the A-Z letters, which float over the list
				if (tab === 'tracks')
					return <View layout={{ paddingRight: AZ_SCROLLER_WIDTH }}>{track}</View>
				return row.rank ? <RankedRow rank={row.rank}>{track}</RankedRow> : track
			}
			case 'loading':
				return loadingRow
			case 'release':
				return <ReleaseCard album={row.album} />
			case 'albums':
				return <AlbumGridRow albums={row.albums} size={gridSize} />
			case 'album':
				return <ItemRow item={row.album} />
			case 'carousel':
				return (
					<HorizontalCardList
						data={row.albums}
						slice={false}
						renderItem={({ item }) => albumCard(item)}
					/>
				)
			case 'more':
				return (
					<View layout={{ paddingHorizontal: 7, paddingVertical: 10 }}>
						<Button
							variant='outlined'
							opacity={0.6}
							onPress={() => toggleSection(row.section)}>
							<JText fontSize='2' fontWeight='6' {...sizableTextMetrics('2')}>
								{t(row.expanded ? 'artist.showLess' : 'artist.showMore')}
							</JText>
							<Icon name={row.expanded ? 'chevron-up' : 'chevron-down'} />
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
		['home', 'discography', 'tracks', 'playlists', 'info'] as const
	).map((key) => ({ key, title: t(`artist.tabs.${key}`) }))

	const loading =
		(tab === 'tracks' && tracksQuery.isPending) ||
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
		loadingRow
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
		<View ref={page} layout={{ flex: 1 }}>
			<RecycledList<ArtistRow>
				ref={list}
				testID='artist-list'
				data={rows}
				keyExtractor={(row) => `${tab}-${row.key}`}
				getItemType={(row) => row.type}
				renderItem={renderItem}
				ListHeaderComponent={
					<View ref={header}>
						<ArtistHero artist={artist} />
						<InternetConnectionWatcher />
						<ArtistTabs tabs={tabs} selected={tab} onSelect={setTab} />
					</View>
				}
				ListFooterComponent={footer}
				onScroll={followHeader}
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
					},
					tintColor: theme.primary,
				}}
				layout={{ flex: 1 }}
			/>
			<ArtistLetterScroller
				ref={letterScroller}
				visible={tab === 'tracks' && rows.length > 0}
				headerHeight={heroHeight + ARTIST_TABS_HEIGHT}
				minTop={barHeight}
				query={tracksQuery}
				onScrollToSection={scrollToLetterSection}
			/>
			<ArtistHeroBar artist={artist} solid={scrolled} />
		</View>
	)
}
