import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import React, { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Track from '../Global/components/Track'
import FavoriteButton from '../Global/components/favorite-button'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import SectionList from '../Global/components/Lists/section-list'
import type { SpringPreset } from '../Global/utils/sheet'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import AlbumTrackListFooter from './footer'
import AlbumTrackListHeader from './header'
import { useAreAllDownloaded } from '../../hooks/downloads'
import { useAlbumDiscs } from '../../api/queries/album'
import { ItemKeyExtractor } from '../../utils/parsing/key-extractor'
import AlbumSectionHeader from './section-header'
import { useTheme } from '../../theme'
import { sizableTextMetrics, spaceTokens } from '../../theme/tokens'

/** `quick` {duration: 220, bounce: 0.3} from `@tamagui/animation-helpers@3.3.3`, converted like the Card's `bouncy`. */
const QUICK: SpringPreset = { duration: 0.23, dampingRatio: 0.7 }

const enterQuick = (view: ViewSpec | null) => {
	if (!view) return
	view.opacity = 0
	view.animateSpring(QUICK.duration, QUICK.dampingRatio, () => {
		view.opacity = 1
	}).startAnimation()
}

/**
 * The header-right controls of the Album screen: download or remove downloads, and favourite.
 */
export function AlbumHeaderRight({
	album,
	albumTrackList,
}: {
	album: BaseItemDto
	albumTrackList: BaseItemDto[] | undefined
}): React.JSX.Element {
	const isDownloaded = useAreAllDownloaded(albumTrackList?.map(({ Id }) => Id) ?? [])

	// TODO(#68): useDeleteDownloads().mutate(ids), useDownloadTracks().mutate(tracks) and its pending Spinner
	const handleDeleteDownload = () => {}
	const handleDownload = () => {}

	return (
		<View
			layout={{
				flexDirection: 'row',
				gap: spaceTokens['2'],
				justifyContent: 'center',
			}}>
			{albumTrackList &&
				(isDownloaded ? (
					<View key='broom' ref={enterQuick}>
						<Icon color='warning' name='broom' onPress={handleDeleteDownload} />
					</View>
				) : (
					<View key='download' ref={enterQuick}>
						<Icon
							color='success'
							name='download-circle-outline'
							onPress={handleDownload}
						/>
					</View>
				))}
			<FavoriteButton item={album} />
		</View>
	)
}

/**
 * The screen for an Album's track list
 *
 * @param album The album to show
 *
 * @returns A React component
 */
export function Album({ album }: { album: BaseItemDto }): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const theme = useTheme()

	const { data: discs, isPending, refetch } = useAlbumDiscs(album)

	const sections = (Array.isArray(discs) ? discs : []).map(({ title, data }) => ({
		title,
		data: Array.isArray(data) ? data : [],
	}))

	const hasMultipleSections = sections.length > 1

	const albumTrackList = discs?.flatMap((disc) => disc.data)

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => <AlbumHeaderRight album={album} albumTrackList={albumTrackList} />,
		})
	}, [album, navigation, albumTrackList])

	const onRefresh = async () => {
		await refetch()
	}

	return (
		<SectionList
			sections={sections}
			keyExtractor={ItemKeyExtractor}
			renderSectionHeader={
				!isPending && hasMultipleSections
					? ({ section }) => <AlbumSectionHeader discNumber={section.title} />
					: undefined
			}
			ListHeaderComponent={<AlbumTrackListHeader album={album} />}
			renderItem={({ item: track, index }) => {
				const trackIndexInAlbum =
					albumTrackList?.findIndex(({ Id }) => Id === track.Id) ?? index

				return (
					<Track
						testID={`album-track-${trackIndexInAlbum}`}
						navigation={navigation}
						track={track}
						tracklist={albumTrackList}
						index={trackIndexInAlbum}
						queue={album}
					/>
				)
			}}
			ListFooterComponent={<AlbumTrackListFooter album={album} freeze={isPending} />}
			ListEmptyComponent={
				<View layout={{ margin: spaceTokens['4'] }}>
					{isPending ? null : (
						<JText
							fontSize='3'
							fontWeight='6'
							textAlign='center'
							color='borderColor'
							{...sizableTextMetrics('3')}>
							{t('album.noTracks')}
						</JText>
					)}
				</View>
			}
			layout={{ flex: 1 }}
			onScrollBeginDrag={closeAllSwipeableRows}
			refreshControl={{
				refreshing: isPending,
				onRefresh,
				tintColor: theme.primary,
			}}
		/>
	)
}
