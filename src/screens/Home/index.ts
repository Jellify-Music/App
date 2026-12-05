import { createNativeStackNavigator } from '../static'
import { stackScreenOptions } from '../navigation'
import placeholderScreen from '../placeholder'
import type HomeStackParamList from './types'
import { BaseStackScreens } from '../base-stack'
import i18n from '../../i18n'
import { Home } from '../../components/Home'

const HomeComponent = Home
const HomeArtistsScreen = placeholderScreen('HomeArtists')
const HomeTracksScreen = placeholderScreen('HomeTracks')
const RecentPlaylistsScreen = placeholderScreen('RecentPlaylists')

const HomeStack = createNativeStackNavigator<HomeStackParamList>({
	initialRouteName: 'HomeScreen',
	screenOptions: stackScreenOptions,
	screens: {
		HomeScreen: {
			screen: HomeComponent,
			options: {
				title: i18n.t('navigation.home'),
			},
		},
		...BaseStackScreens,
		RecentArtists: {
			screen: HomeArtistsScreen,
			options: {
				title: i18n.t('home.recentArtists'),
			},
		},
		MostPlayedArtists: {
			screen: HomeArtistsScreen,
			options: {
				title: i18n.t('home.mostPlayed'),
			},
		},
		RecentTracks: {
			screen: HomeTracksScreen,
			options: {
				title: i18n.t('home.recentlyPlayed'),
			},
		},
		MostPlayedTracks: {
			screen: HomeTracksScreen,
			options: {
				title: i18n.t('home.onRepeat'),
			},
		},
		RecentPlaylists: {
			screen: RecentPlaylistsScreen,
			options: {
				title: i18n.t('home.yourPlaylists'),
			},
		},
	},
})

export default HomeStack
