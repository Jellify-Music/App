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
import i18n from '../../i18n'

const Stack = createStackNavigator<DiscoverStackParamList>()

export default function DiscoverStack() {
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='Discover'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='Discover'
				component={Index}
				options={{ title: i18n.t('navigation.discover') }}
			/>
			{BaseStackScreens(Stack)}
			<Stack.Screen
				name='Albums'
				component={DiscoverAlbums}
				options={({ route }) => ({ title: getAlbumScreenTitle(route.params.type) })}
			/>
			<Stack.Screen
				name='PublicPlaylists'
				component={PublicPlaylists}
				options={() => ({
					title: i18n.t('discover.playlistsOn', {
						server: getPublicServerInfo()?.ServerName ?? 'Jellyfin',
					}),
				})}
			/>
			<Stack.Screen
				name='SuggestedArtists'
				component={SuggestedArtists}
				options={{ title: i18n.t('discover.artistsForYou') }}
			/>
		</Stack.Navigator>
	)
}

function getAlbumScreenTitle(type: DiscoverAlbumScreenType) {
	switch (type) {
		case DiscoverAlbumScreenType.RecentlyAdded:
			return i18n.t('discover.recentlyAdded')
		case DiscoverAlbumScreenType.Suggested:
			return i18n.t('discover.moreFromTheVault')
		default:
			return i18n.t('discover.albumsOn', {
				server: getPublicServerInfo()?.ServerName ?? 'Jellyfin',
			})
	}
}
