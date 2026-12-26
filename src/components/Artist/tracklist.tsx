import { useLayoutEffect } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import RecycledList from '../Global/components/Lists/recycled-list'
import Track from '../Global/components/Track'
import TracklistHeader from '../Global/components/tracklist-header'
import DownloadButton from '../Global/components/download-button'
import JText from '../Global/components/text'
import Spinner from '../Global/components/spinner'
import { closeAllSwipeableRows } from '../Global/components/SwipeableRow/registery'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import { ITEM_ROW_HEIGHT } from '../../configs/styling/dimensions'
import { ItemKeyExtractor } from '../../utils/parsing/key-extractor'
import { sizableTextMetrics } from '../../theme/tokens'
import { useTheme } from '../../theme'

/** A list of an artist's tracks, shown as a playlist. */
export default function ArtistTracklist({
	artist,
	title,
	tracks: data,
	isPending,
	refetch,
	testIDPrefix,
}: {
	artist: BaseItemDto
	title: string
	tracks: BaseItemDto[] | undefined
	isPending: boolean
	refetch: () => unknown
	testIDPrefix: string
}) {
	const { t } = useTranslation()

	const theme = useTheme()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const tracks = data ?? []

	useLayoutEffect(() => {
		navigation.setOptions({
			headerRight: () => <DownloadButton tracks={data} />,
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
						testID={`${testIDPrefix}-${index}`}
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
