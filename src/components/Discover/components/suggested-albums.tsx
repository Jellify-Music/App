import React from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigation } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import { Animated, fadeIn } from 'app-animations'
import DiscoverSectionHeader from './section-header'
import { DiscoverAlbumScreenType } from '../../../screens/Discover/types'
import type DiscoverStackParamList from '../../../screens/Discover/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { formatArtistNames } from '../../../utils/formatting/artist-names'
import { useDiscoverAlbums } from '../../../api/queries/suggestions'

export default function SuggestedAlbums(): React.JSX.Element {
	const { t } = useTranslation()

	const suggestedAlbumsInfiniteQuery = useDiscoverAlbums()

	const navigation = useNavigation<NativeStackNavigationProp<DiscoverStackParamList>>()

	const suggestedAlbumsExist =
		suggestedAlbumsInfiniteQuery.data && suggestedAlbumsInfiniteQuery.data.length > 0

	const renderItem = ({ item }: { item: BaseItemDto }) => (
		<ItemCard
			caption={item.Name}
			subCaption={formatArtistNames(item.Artists)}
			size={104}
			item={item}
			onPress={() => {
				navigation.navigate('Album', { album: item })
			}}
			captionAlign='left'
		/>
	)

	return suggestedAlbumsExist ? (
		<Animated.View {...fadeIn} testID='discover-suggested-albums'>
			<DiscoverSectionHeader
				title={t('discover.moreFromTheVault')}
				onPress={() => {
					navigation.navigate('Albums', { type: DiscoverAlbumScreenType.Suggested })
				}}
			/>

			<HorizontalCardList data={suggestedAlbumsInfiniteQuery.data} renderItem={renderItem} />
		</Animated.View>
	) : (
		<></>
	)
}
