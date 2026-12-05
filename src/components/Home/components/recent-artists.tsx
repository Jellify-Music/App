import { useTranslation } from 'react-i18next'
import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import type HomeStackParamList from '../../../screens/Home/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { useRecentArtists } from '../../../api/queries/recents'
import { pickFirstGenre } from '../../../utils/formatting/genres'
import AnimatedRow from '../../Global/utils/Animated/row'
import { openContextSheet } from '../../../stores/context'
import HomeSectionHeader from './section-header'

export default function RecentArtists(): React.JSX.Element {
	const { t } = useTranslation()

	const recentArtistsInfiniteQuery = useRecentArtists()

	const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>()

	const handleHeaderPress = () => {
		navigation.navigate('RecentArtists')
	}

	const renderItem = ({ item: recentArtist }: { item: BaseItemDto }) => (
		<ItemCard
			item={recentArtist}
			caption={recentArtist.Name ?? t('placeholders.unknownArtist')}
			subCaption={pickFirstGenre(recentArtist.Genres)}
			onPress={() => {
				navigation.navigate('Artist', {
					artist: recentArtist,
				})
			}}
			onLongPress={() => {
				openContextSheet({
					item: recentArtist,
					navigation,
				})
			}}
		/>
	)

	return recentArtistsInfiniteQuery.data ? (
		<AnimatedRow testID='home-recent-artists'>
			<HomeSectionHeader title={t('home.recentArtists')} onPress={handleHeaderPress} />

			<HorizontalCardList data={recentArtistsInfiniteQuery.data} renderItem={renderItem} />
		</AnimatedRow>
	) : (
		<></>
	)
}
