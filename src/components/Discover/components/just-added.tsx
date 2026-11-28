import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import HorizontalCardList from '../../Global/components/horizontal-list'
import ItemCard from '../../Global/components/Card'
import { H4, XStack } from 'tamagui'
import Icon from '../../Global/components/icon'
import { useNavigation } from '@react-navigation/native'
import DiscoverStackParamList, { DiscoverAlbumScreenType } from '../../../screens/Discover/types'
import navigationRef from '../../../screens/navigation'
import { useRecentlyAddedAlbums } from '../../../api/queries/album'
import AnimatedRow from '../../Global/utils/Animated/row'
import { useTranslation } from 'react-i18next'

export default function RecentlyAdded(): React.JSX.Element {
	const { t } = useTranslation()

	const recentlyAddedAlbumsInfinityQuery = useRecentlyAddedAlbums()

	const navigation = useNavigation<NativeStackNavigationProp<DiscoverStackParamList>>()

	const recentlyAddedExists =
		recentlyAddedAlbumsInfinityQuery.data && recentlyAddedAlbumsInfinityQuery.data.length > 0

	return recentlyAddedExists ? (
		<AnimatedRow testID='discover-recently-added'>
			<XStack
				alignItems='center'
				onPress={() => {
					navigation.navigate('Albums', {
						type: DiscoverAlbumScreenType.RecentlyAdded,
					})
				}}
				transition='quick'
				opacity='1 press:0.6'
				marginHorizontal='2'
			>
				<H4 userSelect='none'>{t('discover.recentlyAdded')}</H4>
				<Icon name='arrow-right' />
			</XStack>

			<HorizontalCardList
				data={recentlyAddedAlbumsInfinityQuery.data}
				renderItem={({ item }) => (
					<ItemCard
						caption={item.Name}
						subCaption={`${item.Artists?.join(' • ')}`}
						size={'10'}
						item={item}
						onPress={() => {
							navigation.navigate('Album', {
								album: item,
							})
						}}
						onLongPress={() => {
							navigationRef.navigate('Context', {
								item,
								navigation,
							})
						}}
						captionAlign='left'
					/>
				)}
			/>
		</AnimatedRow>
	) : (
		<></>
	)
}
