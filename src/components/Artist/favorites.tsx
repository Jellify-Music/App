import { useLayoutEffect } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import RecycledList from '../Global/components/Lists/recycled-list'
import Track from '../Global/components/Track'
import TracklistHeader from '../Global/components/tracklist-header'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import Spinner from '../Global/components/spinner'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import useDownloadTracks, { useDeleteDownloads } from '../../hooks/downloads/mutations'
import { useAreAllDownloaded } from '../../hooks/downloads'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import { ITEM_ROW_HEIGHT } from '../../configs/styling/dimensions'
import { ItemKeyExtractor } from '../../utils/parsing/key-extractor'
import { sizableTextMetrics } from '../../theme/tokens'
import { useTheme } from '../../theme'
import { useArtistFavoriteTracks } from './queries'

/** The user's favorite tracks by an artist, most played first, shown as a playlist. */
export default function ArtistFavorites({ artist }: { artist: BaseItemDto }) {
	const { t } = useTranslation()

	const theme = useTheme()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const { data, isPending, refetch } = useArtistFavoriteTracks(artist.Id!)
	const tracks = data ?? []

	const title = t('artist.sections.favoriteTracks')

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => <DownloadControl tracks={data ?? []} />,
		})
	}, [navigation, data])

	return (
		<View layout={{ flex: 1 }}>
			<RecycledList<BaseItemDto>
				data={tracks}
				keyExtractor={ItemKeyExtractor}
				estimatedItemSize={ITEM_ROW_HEIGHT}
				ListHeaderComponent={
					<TracklistHeader
						item={artist}
						title={title}
						runTimeTicks={tracks.reduce(
							(total, track) => total + (track.RunTimeTicks ?? 0),
							0,
						)}
						tracks={tracks}
						queue={title}
					/>
				}
				renderItem={({ item, index }) => (
					<Track
						showArtwork
						navigation={navigation}
						track={item}
						index={index}
						tracklist={tracks}
						queue={title}
						testID={`favorite-track-${index}`}
					/>
				)}
				ListEmptyComponent={
					<View layout={{ alignItems: 'center', padding: 20 }}>
						{isPending ? (
							<Spinner color='primary' />
						) : (
							<JText fontSize='3' color='neutral' {...sizableTextMetrics('3')}>
								{t('common.noItems')}
							</JText>
						)}
					</View>
				}
				onScrollBeginDrag={closeAllSwipeableRows}
				refreshControl={{
					refreshing: false,
					onRefresh: () => {
						refetch()
					},
					tintColor: theme.primary,
				}}
				layout={{ flex: 1 }}
			/>
		</View>
	)
}

function DownloadControl({ tracks }: { tracks: BaseItemDto[] }) {
	const { t } = useTranslation()

	const { mutate: download, isPending: downloading } = useDownloadTracks()

	const { mutate: remove } = useDeleteDownloads()

	const ids = tracks.map(({ Id }) => Id!)

	const downloaded = useAreAllDownloaded(ids)

	if (tracks.length === 0) return null

	if (downloading) return <Spinner color='success' />

	return downloaded ? (
		<Icon
			name='broom'
			color='warning'
			accessibilityLabel={t('artist.removeDownloads')}
			onPress={() => remove(ids)}
		/>
	) : (
		<Icon
			name='download-circle-outline'
			color='success'
			accessibilityLabel={t('artist.downloadAll')}
			onPress={() => download(tracks)}
		/>
	)
}
