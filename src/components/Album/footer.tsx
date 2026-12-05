import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import { useNavigation } from 'nitro-ui-navigation'
import { View, type ViewSpec } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import type { BaseStackParamList, NativeStackNavigationProp } from '../../screens/types'
import ItemCard from '../Global/components/Card'
import ItemRow from '../Global/components/item-row'
import JText from '../Global/components/text'
import Spinner from '../Global/components/spinner'
import { AnimatedList } from '../Global/components/Lists/utils'
import { fadeIn } from '../Global/utils/Animated'
import { useSimilarItems } from '../../api/queries/suggestions'
import { formatArtistNames } from '../../utils/formatting/artist-names'
import { openContextSheet } from '../../stores/context'
import { sizableTextLineBox, sizableTextMetrics, sizeTokens, spaceTokens } from '../../theme/tokens'

const CARD_HEIGHT = spaceTokens['2'] + sizeTokens['8'] + spaceTokens['1'] + sizableTextLineBox * 2

const fadeInOnMount = (view: ViewSpec | null) => {
	if (view) fadeIn(view)
}

export default function AlbumTrackListFooter({
	album,
	freeze,
}: {
	album: BaseItemDto
	freeze: boolean
}): React.JSX.Element | null {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<BaseStackParamList>>()

	const { data: suggestions, isPending: isLoadingSuggestions } = useSimilarItems(album)

	if (freeze) return null

	return (
		<View layout={{ gap: spaceTokens['3'], marginVertical: spaceTokens['2'] }}>
			{album.ArtistItems && album.ArtistItems.length > 1 && (
				<View>
					<View layout={{ marginHorizontal: spaceTokens['2'] }}>
						<JText fontWeight='6' {...sizableTextMetrics('3')}>
							{t('album.featuring')}
						</JText>
					</View>

					{album.ArtistItems.map((artist, index) => (
						<ItemRow
							key={`${artist.Id}-${index}`}
							circular
							item={artist}
							onPress={() => {
								navigation.navigate('Artist', {
									artist,
								})
							}}
							onLongPress={() => {
								openContextSheet({ item: artist })
							}}
						/>
					))}
				</View>
			)}

			{suggestions && suggestions.length > 0 && (
				<View ref={fadeInOnMount}>
					<View layout={{ marginHorizontal: spaceTokens['2'] }}>
						<JText fontWeight='6' {...sizableTextMetrics('3')}>
							{t('album.similarAlbums')}
						</JText>
					</View>
					{/* TODO(#120): HorizontalCardList */}
					<AnimatedList<BaseItemDto>
						horizontal
						data={suggestions.slice(0, 15)}
						estimatedItemSize={100}
						contentPadding={{ left: 4, right: 4 }}
						layout={{ height: CARD_HEIGHT, flex: 0, overflow: 'hidden' }}
						renderItem={({ item: similarAlbum }) => (
							<ItemCard
								size='8'
								item={similarAlbum}
								caption={similarAlbum.Name ?? t('placeholders.unknownAlbum')}
								subCaption={formatArtistNames(similarAlbum.Artists ?? [])}
								onPress={() => {
									navigation.push('Album', {
										album: similarAlbum,
									})
								}}
								onLongPress={() => {
									openContextSheet({ item: similarAlbum })
								}}
								captionAlign='left'
							/>
						)}
						ListEmptyComponent={
							<View>
								{isLoadingSuggestions ? (
									<View layout={{ alignSelf: 'center' }}>
										<Spinner color='primary' />
									</View>
								) : (
									<JText textAlign='center'>{t('album.noSimilarAlbums')}</JText>
								)}
							</View>
						}
					/>
				</View>
			)}
		</View>
	)
}
