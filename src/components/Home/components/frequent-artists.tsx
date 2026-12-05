import { useTranslation } from 'react-i18next'
import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import type HomeStackParamList from '../../../screens/Home/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { useFrequentlyPlayedArtists } from '../../../api/queries/frequents'
import { pickFirstGenre } from '../../../utils/formatting/genres'
import AnimatedRow from '../../Global/utils/Animated/row'
import { openContextSheet } from '../../../stores/context'
import HomeSectionHeader from './section-header'

export default function FrequentArtists(): React.JSX.Element {
	const { t } = useTranslation()

	const frequentArtistsInfiniteQuery = useFrequentlyPlayedArtists()

	const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>()

	const handleHeaderPress = () => {
		navigation.navigate('MostPlayedArtists')
	}

	const renderItem = ({ item: artist }: { item: BaseItemDto }) => (
		<ItemCard
			item={artist}
			caption={artist.Name ?? t('placeholders.unknownArtist')}
			subCaption={pickFirstGenre(artist.Genres)}
			onPress={() => {
				navigation.navigate('Artist', {
					artist: artist,
				})
			}}
			onLongPress={() => {
				openContextSheet({
					item: artist,
					navigation,
				})
			}}
		/>
	)

	return frequentArtistsInfiniteQuery.data ? (
		<AnimatedRow testID='home-frequent-artists'>
			<HomeSectionHeader title={t('home.mostPlayed')} onPress={handleHeaderPress} />

			<HorizontalCardList data={frequentArtistsInfiniteQuery.data} renderItem={renderItem} />
		</AnimatedRow>
	) : (
		<></>
	)
}
