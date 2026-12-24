import { useTranslation } from 'react-i18next'
import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import { type BaseItemDto, BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import type HomeStackParamList from '../../../screens/Home/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { useRecentlyPlayedTracks } from '../../../api/queries/recents'
import { Animated, fadeIn } from 'app-animations'
import { loadNewQueue } from '../../../player/queuing'
import HomeSectionHeader from './section-header'

export default function RecentlyPlayed(): React.JSX.Element {
	const { t } = useTranslation()

	const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>()

	const tracksInfiniteQuery = useRecentlyPlayedTracks()

	const tracks = tracksInfiniteQuery.data?.filter(({ Type }) => Type === BaseItemKind.Audio)

	const handleItemPress = (recentItem: BaseItemDto) => {
		if (recentItem.Type === BaseItemKind.Audio)
			loadNewQueue({
				track: recentItem,
				index: tracks?.indexOf(recentItem),
				tracklist: tracks ?? [recentItem],
				queue: 'Recently Played',
				startPlayback: true,
			})
		else {
			navigation.navigate('Album', {
				album: recentItem,
			})
		}
	}

	const renderItem = ({ item, index }: { item: BaseItemDto; index: number }) => (
		<ItemCard
			caption={item.Name}
			subCaption={`${item.Artists?.join(', ')}`}
			testID={`recently-played-${index}`}
			item={item}
			onPress={() => handleItemPress(item)}
			captionAlign='left'
		/>
	)

	return tracksInfiniteQuery.data ? (
		<Animated.View {...fadeIn} testID='home-recently-played'>
			<HomeSectionHeader
				title={t('home.playItAgain')}
				onPress={() => {
					navigation.navigate('RecentTracks')
				}}
			/>

			<HorizontalCardList data={tracksInfiniteQuery.data} renderItem={renderItem} />
		</Animated.View>
	) : (
		<></>
	)
}
