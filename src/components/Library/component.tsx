import { createMaterialTopTabNavigator } from '../../screens/material-top-tabs'
import LibraryTabBar from './tab-bar'
import InternetConnectionWatcher from '../Network/internetConnectionWatcher'
import AlbumsTab from './components/albums-tab'
import ArtistsTab from './components/artists-tab'
import PlaylistsTab from './components/playlists-tab'
import TracksTab from './components/tracks-tab'
import i18n from '../../i18n'

const Tab = createMaterialTopTabNavigator()

export default function LibraryTabs() {
	return (
		<Tab.Navigator
			tabBar={(props) => (
				<>
					<LibraryTabBar {...props} />
					<InternetConnectionWatcher />
				</>
			)}
			screenOptions={({ theme }) => ({
				swipeEnabled: false, // Disable tab swiped to prevent conflicts with SwipeableRow gestures
				tabBarIndicatorStyle: {
					borderBottomWidth: 4,
					borderBottomColor: theme.colors.primary,
				},
				tabBarActiveTintColor: theme.colors.primary,
				tabBarInactiveTintColor: theme.colors.border,
				tabBarStyle: {
					backgroundColor: theme.colors.background,
				},
				tabBarLabelStyle: {
					fontSize: 14,
					fontFamily: 'Figtree-Bold',
				},
				tabBarPressOpacity: 0.5,
				lazy: true, // Enable lazy loading to prevent all tabs from mounting simultaneously
			})}>
			<Tab.Screen
				name='Artists'
				component={ArtistsTab}
				options={{
					title: i18n.t('library.tabs.artists'),
					tabBarButtonTestID: 'library-artists-tab-button',
				}}
			/>
			<Tab.Screen
				name='Albums'
				component={AlbumsTab}
				options={{
					title: i18n.t('library.tabs.albums'),
					tabBarButtonTestID: 'library-albums-tab-button',
				}}
			/>
			<Tab.Screen
				name='Tracks'
				component={TracksTab}
				options={{
					title: i18n.t('library.tabs.tracks'),
					tabBarButtonTestID: 'library-tracks-tab-button',
				}}
			/>
			<Tab.Screen
				name='Playlists'
				component={PlaylistsTab}
				options={{
					title: i18n.t('library.tabs.playlists'),
					tabBarButtonTestID: 'library-playlists-tab-button',
				}}
			/>
		</Tab.Navigator>
	)
}
