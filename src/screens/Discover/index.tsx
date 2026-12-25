import { createStackNavigator } from 'nitro-ui-navigation'
import Index from '../../components/Discover'
import DiscoverAlbums from './albums'
import PublicPlaylists from './playlists'
import SuggestedArtists from './artists'
import type DiscoverStackParamList from './types'
import { DiscoverAlbumScreenType } from './types'
import { BaseStackScreens } from '../base-stack'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import { getPublicServerInfo } from '../../api/queries/public-server-info'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'

const Stack = createStackNavigator<DiscoverStackParamList>()

export default function DiscoverStack() {
	const { t } = useTranslation()
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='Discover'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='Discover'
				component={Index}
				options={{ title: t('navigation.discover') }}
			/>
			{BaseStackScreens(Stack)}
			<Stack.Screen
				name='Albums'
				component={DiscoverAlbums}
				options={({ route }) => ({ title: getAlbumScreenTitle(route.params.type, t) })}
			/>
			<Stack.Screen
				name='PublicPlaylists'
				component={PublicPlaylists}
				options={() => ({
					title: t('discover.playlistsOn', {
						server: getPublicServerInfo()?.ServerName ?? 'Jellyfin',
					}),
				})}
			/>
			<Stack.Screen
				name='SuggestedArtists'
				component={SuggestedArtists}
				options={{ title: t('discover.artistsForYou') }}
			/>
		</Stack.Navigator>
	)
}

function getAlbumScreenTitle(type: DiscoverAlbumScreenType, t: TFunction) {
	switch (type) {
		case DiscoverAlbumScreenType.RecentlyAdded:
			return t('discover.recentlyAdded')
		case DiscoverAlbumScreenType.Suggested:
			return t('discover.moreFromTheVault')
		default:
			return t('discover.albumsOn', {
				server: getPublicServerInfo()?.ServerName ?? 'Jellyfin',
			})
	}
}
