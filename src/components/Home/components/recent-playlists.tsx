import { useTranslation } from 'react-i18next'
import React from 'react'
import { useNavigation } from 'nitro-ui-navigation'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import ItemCard from '../../Global/components/Card'
import HorizontalCardList from '../../Global/components/horizontal-list'
import type HomeStackParamList from '../../../screens/Home/types'
import type { NativeStackNavigationProp } from '../../../screens/types'
import { pickFirstGenre } from '../../../utils/formatting/genres'
import AnimatedRow from '../../Global/utils/Animated/row'
import { useRecentlyUpdatedPlaylists } from '../../../api/queries/playlist'
import { openContextSheet } from '../../../stores/context'
import HomeSectionHeader from './section-header'

export default function RecentPlaylists(): React.JSX.Element {
	const { t } = useTranslation()

	const recentPlaylistsQuery = useRecentlyUpdatedPlaylists()

	const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>()

	const handleHeaderPress = () => {
		navigation.navigate('RecentPlaylists')
	}

	const renderItem = ({ item: recentPlaylist }: { item: BaseItemDto }) => (
		<ItemCard
			item={recentPlaylist}
			caption={recentPlaylist.Name ?? t('placeholders.unknownPlaylist')}
			captionAlign='left'
			subCaption={pickFirstGenre(recentPlaylist.Genres)}
			onPress={() => {
				navigation.navigate('Playlist', {
					playlist: recentPlaylist,
					canEdit: true,
				})
			}}
			onLongPress={() => {
				openContextSheet({
					item: recentPlaylist,
					navigation,
				})
			}}
		/>
	)

	return recentPlaylistsQuery.data ? (
		<AnimatedRow testID='home-recent-playlists'>
			<HomeSectionHeader title={t('home.yourPlaylists')} onPress={handleHeaderPress} />

			<HorizontalCardList data={recentPlaylistsQuery.data} renderItem={renderItem} />
		</AnimatedRow>
	) : (
		<></>
	)
}
