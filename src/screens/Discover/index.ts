import { createNativeStackNavigator } from '../static'
import placeholderScreen from '../placeholder'
import type DiscoverStackParamList from './types'
import { DiscoverAlbumScreenType } from './types'
import { BaseStackScreens } from '../base-stack'
import { stackScreenOptions } from '../navigation'
import { getPublicServerInfo } from '../../api/queries/public-server-info'
import i18n from '../../i18n'
import type { RouteProp } from '@react-navigation/core'

const Index = placeholderScreen('Discover')
const DiscoverAlbums = placeholderScreen('Albums')
const PublicPlaylists = placeholderScreen('PublicPlaylists')
const SuggestedArtists = placeholderScreen('SuggestedArtists')

const DiscoverStack = createNativeStackNavigator<DiscoverStackParamList>({
	initialRouteName: 'Discover',
	screenOptions: stackScreenOptions,
	screens: {
		Discover: {
			screen: Index,
			options: {
				title: i18n.t('navigation.discover'),
			},
		},
		...BaseStackScreens,
		Albums: {
			screen: DiscoverAlbums,
			options: ({ route }: { route: RouteProp<DiscoverStackParamList, 'Albums'> }) => ({
				title: getAlbumScreenTitle(route.params.type),
			}),
		},
		PublicPlaylists: {
			screen: PublicPlaylists,
			options: () => ({
				title: i18n.t('discover.playlistsOn', {
					server: getPublicServerInfo()?.ServerName ?? 'Jellyfin',
				}),
			}),
		},
		SuggestedArtists: {
			screen: SuggestedArtists,
			options: {
				title: i18n.t('discover.artistsForYou'),
			},
		},
	},
})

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

export default DiscoverStack
