import { useTranslation } from 'react-i18next'
import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import type HomeStackParamList from '../../../screens/Home/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { useFrequentlyPlayedTracks } from '../../../api/queries/frequents'
import AnimatedRow from '../../Global/utils/Animated/row'
import { loadNewQueue } from '../../../player/queuing'
import { openContextSheet } from '../../../stores/context'
import HomeSectionHeader from './section-header'

export default function FrequentlyPlayedTracks(): React.JSX.Element {
	const { t } = useTranslation()

	const tracksInfiniteQuery = useFrequentlyPlayedTracks()

	const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>()

	const renderItem = ({ item: track, index }: { item: BaseItemDto; index: number }) => (
		<ItemCard
			item={track}
			caption={track.Name}
			subCaption={`${track.Artists?.join(' • ')}`}
			onPress={async () => {
				await loadNewQueue({
					track,
					index,
					tracklist: tracksInfiniteQuery.data ?? [track],
					queue: 'On Repeat',
					startPlayback: true,
				})
			}}
			onLongPress={() => {
				openContextSheet({
					item: track,
					navigation,
				})
			}}
			marginHorizontal='1'
			captionAlign='left'
		/>
	)

	return tracksInfiniteQuery.data ? (
		<AnimatedRow testID='home-frequent-tracks'>
			<HomeSectionHeader
				title={t('home.onRepeat')}
				onPress={() => {
					navigation.navigate('MostPlayedTracks')
				}}
			/>

			<HorizontalCardList data={tracksInfiniteQuery.data} renderItem={renderItem} />
		</AnimatedRow>
	) : (
		<></>
	)
}
