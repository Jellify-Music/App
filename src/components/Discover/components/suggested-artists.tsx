import React from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigation } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import AnimatedRow from '../../Global/utils/Animated/row'
import DiscoverSectionHeader from './section-header'
import type DiscoverStackParamList from '../../../screens/Discover/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { pickFirstGenre } from '../../../utils/formatting/genres'
import { useDiscoverArtists } from '../../../api/queries/suggestions'
import { openContextSheet } from '../../../stores/context'

export default function SuggestedArtists(): React.JSX.Element {
	const { t } = useTranslation()

	const suggestedArtistsInfiniteQuery = useDiscoverArtists()

	const navigation = useNavigation<NativeStackNavigationProp<DiscoverStackParamList>>()

	const suggestedArtistsExist =
		suggestedArtistsInfiniteQuery.data && suggestedArtistsInfiniteQuery.data.length > 0

	const renderItem = ({ item, index }: { item: BaseItemDto; index: number }) => (
		<ItemCard
			caption={item.Name}
			subCaption={pickFirstGenre(item.Genres)}
			size={104}
			item={item}
			onPress={() => {
				navigation.navigate('Artist', { artist: item })
			}}
			onLongPress={() => {
				openContextSheet({ item, navigation })
			}}
			testID={`suggested-artist-item-${index}`}
		/>
	)

	return suggestedArtistsExist ? (
		<AnimatedRow testID='discover-suggested-artists'>
			<DiscoverSectionHeader
				title={t('discover.artistsForYou')}
				onPress={() => navigation.navigate('SuggestedArtists')}
			/>

			<HorizontalCardList data={suggestedArtistsInfiniteQuery.data} renderItem={renderItem} />
		</AnimatedRow>
	) : (
		<></>
	)
}
