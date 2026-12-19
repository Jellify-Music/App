import { createStackNavigator } from 'nitro-ui-navigation'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import type HomeStackParamList from './types'
import { BaseStackScreens } from '../base-stack'
import i18n from '../../i18n'
import { Home } from '../../components/Home'

import HomeArtistsScreen from './artists'
import HomeTracksScreen from './tracks'
import RecentPlaylistsScreen from './playlists'

const Stack = createStackNavigator<HomeStackParamList>()

export default function HomeStack() {
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='HomeScreen'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='HomeScreen'
				component={Home}
				options={{ title: i18n.t('navigation.home') }}
			/>
			{BaseStackScreens(Stack)}
			<Stack.Screen
				name='RecentArtists'
				component={HomeArtistsScreen}
				options={{ title: i18n.t('home.recentArtists') }}
			/>
			<Stack.Screen
				name='MostPlayedArtists'
				component={HomeArtistsScreen}
				options={{ title: i18n.t('home.mostPlayed') }}
			/>
			<Stack.Screen
				name='RecentTracks'
				component={HomeTracksScreen}
				options={{ title: i18n.t('home.recentlyPlayed') }}
			/>
			<Stack.Screen
				name='MostPlayedTracks'
				component={HomeTracksScreen}
				options={{ title: i18n.t('home.onRepeat') }}
			/>
			<Stack.Screen
				name='RecentPlaylists'
				component={RecentPlaylistsScreen}
				options={{ title: i18n.t('home.yourPlaylists') }}
			/>
		</Stack.Navigator>
	)
}
