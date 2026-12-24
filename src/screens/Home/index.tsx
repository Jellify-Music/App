import { createStackNavigator } from 'nitro-ui-navigation'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import type HomeStackParamList from './types'
import { BaseStackScreens } from '../base-stack'
import { useTranslation } from 'react-i18next'
import { Home } from '../../components/Home'

import HomeArtistsScreen from './artists'
import HomeTracksScreen from './tracks'
import RecentPlaylistsScreen from './playlists'

const Stack = createStackNavigator<HomeStackParamList>()

export default function HomeStack() {
	const { t } = useTranslation()
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='HomeScreen'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='HomeScreen'
				component={Home}
				options={{ title: t('navigation.home') }}
			/>
			{BaseStackScreens(Stack)}
			<Stack.Screen
				name='RecentArtists'
				component={HomeArtistsScreen}
				options={{ title: t('home.recentArtists') }}
			/>
			<Stack.Screen
				name='MostPlayedArtists'
				component={HomeArtistsScreen}
				options={{ title: t('home.mostPlayed') }}
			/>
			<Stack.Screen
				name='RecentTracks'
				component={HomeTracksScreen}
				options={{ title: t('home.recentlyPlayed') }}
			/>
			<Stack.Screen
				name='MostPlayedTracks'
				component={HomeTracksScreen}
				options={{ title: t('home.onRepeat') }}
			/>
			<Stack.Screen
				name='RecentPlaylists'
				component={RecentPlaylistsScreen}
				options={{ title: t('home.yourPlaylists') }}
			/>
		</Stack.Navigator>
	)
}
