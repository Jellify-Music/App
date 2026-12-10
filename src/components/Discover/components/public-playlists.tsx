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
import { usePublicServerInfo } from '../../../api/queries/public-server-info'
import { usePublicPlaylists } from '../../../api/queries/playlist'
import { openContextSheet } from '../../../stores/context'

export default function PublicPlaylists(): React.JSX.Element {
	const { t } = useTranslation()

	const result = usePublicPlaylists()

	const navigation = useNavigation<NativeStackNavigationProp<DiscoverStackParamList>>()

	const { data: server } = usePublicServerInfo()

	const publicPlaylistsExist = result.data && result.data.length > 0

	const renderItem = ({ item }: { item: BaseItemDto }) => (
		<ItemCard
			caption={item.Name}
			subCaption={`${item.Genres?.join(', ')}`}
			size={84}
			item={item}
			onPress={() => {
				navigation.navigate('Playlist', { playlist: item, canEdit: false })
			}}
			onLongPress={() => {
				openContextSheet({ item, navigation })
			}}
			captionAlign='left'
		/>
	)

	return publicPlaylistsExist ? (
		<AnimatedRow testID='discover-public-playlists'>
			<DiscoverSectionHeader
				title={t('discover.playlistsOn', { server: server?.ServerName ?? 'Jellyfin' })}
				numberOfLines={1}
				onPress={() => {
					navigation.navigate('PublicPlaylists')
				}}
			/>

			<HorizontalCardList data={result.data} renderItem={renderItem} />
		</AnimatedRow>
	) : (
		<></>
	)
}
