import { ImageType } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import ItemImage from '../Global/components/image'
import { useArtistContext } from '../../providers/Artist'
import FavoriteButton from '../Global/components/favorite-button'
import { InstantMixIconButton } from '../Global/components/instant-mix-button'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import IconButton from '../Global/utils/icon-button'
import { fetchAlbumDiscs } from '../../api/queries/item'
import { getApi } from '../../stores/auth/utils'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import { useArtistTracks } from '../../api/queries/track'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { loadNewQueue } from '../../player/queuing'
import type { ImageUrlOptions } from '../../api/queries/image/utils'
import { handleError } from '../../utils/errors'
import { LoggingContext } from '../../utils/logging'
import { usePressable } from '../../theme/pressable'
import { lineBoxMetrics, sizableTextMetrics, spaceTokens } from '../../theme/tokens'

export default function ArtistHeader(): React.JSX.Element {
	const { t } = useTranslation()

	const api = getApi()

	const { artist, albums } = useArtistContext()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const playArtist = async (shuffled: boolean = false) => {
		if (!albums || albums.length === 0) return

		try {
			const albumTracksPromises = albums.map((album) => fetchAlbumDiscs(api, album))
			const albumDiscs = await Promise.all(albumTracksPromises)

			const allTracks = albumDiscs.flatMap((discs) => discs.flatMap((disc) => disc.data))

			if (allTracks.length === 0) return

			await loadNewQueue({
				track: allTracks[0],
				index: 0,
				tracklist: allTracks,
				queue: artist,
				shuffled,
				startPlayback: true,
			})
		} catch (error) {
			handleError(error, LoggingContext.Queue, 'playArtist', {
				name: artist.Name ?? t('placeholders.unknownArtist'),
			})
		}
	}

	const tracksInfiniteQuery = useArtistTracks(artist.Id!)

	const viewTracksPress = usePressable({
		onPress: () =>
			navigation.navigate('Tracks', {
				tracksInfiniteQuery,
				showAlphabeticalSelector: true,
			}),
		opacity: ICON_PRESS_STYLES.press,
	})

	return (
		<View>
			<ItemImage
				item={artist}
				height='14'
				type={ImageType.Backdrop}
				cornered
				imageOptions={backdropImageOptions}
			/>

			<View layout={{ paddingHorizontal: spaceTokens['2'] }}>
				<View
					layout={{
						flexDirection: 'row',
						alignItems: 'flex-end',
						justifyContent: 'flex-start',
					}}>
					<View
						layout={{
							flexDirection: 'row',
							alignItems: 'center',
							flex: 1,
							justifyContent: 'space-between',
						}}>
						<JText
							fontSize={22}
							{...lineBoxMetrics(22, 26, { flexGrow: 1 })}
							fontWeight={600}>
							{artist.Name}
						</JText>
					</View>
				</View>

				<View
					layout={{
						flexDirection: 'row',
						alignItems: 'center',
						justifyContent: 'space-between',
					}}>
					<View
						layout={{
							flexDirection: 'row',
							alignItems: 'center',
							gap: spaceTokens['3'],
							flex: 1,
						}}>
						<FavoriteButton item={artist} />

						<InstantMixIconButton item={artist} navigation={navigation} />
					</View>

					<View
						layout={{
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'flex-end',
							gap: spaceTokens['3'],
							flex: 1,
						}}>
						<Icon
							size='7'
							color='primary'
							name='shuffle'
							onPress={() => playArtist(true)}
						/>
						<IconButton circular name='play' onPress={() => playArtist(false)} />
					</View>
				</View>

				<View
					gestureRecognizers={viewTracksPress}
					layout={{
						flexDirection: 'row',
						alignItems: 'center',
						justifyContent: 'flex-start',
						marginVertical: spaceTokens['2'],
					}}>
					<JText fontWeight='6' fontSize='3' {...sizableTextMetrics('3')}>
						{t('artist.viewTracks')}
					</JText>

					<Icon name='chevron-right' size='7' />
				</View>
			</View>
		</View>
	)
}

const backdropImageOptions: ImageUrlOptions = {
	maxWidth: 1440,
	maxHeight: 640,
}
