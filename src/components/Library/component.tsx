import { createMaterialTopTabNavigator } from '../../screens/static'
import placeholderScreen from '../../screens/placeholder'
import LibraryTabBar from './tab-bar'
import i18n from '../../i18n'

const PlaylistsTab = placeholderScreen('PlaylistsTab')
const TracksTab = placeholderScreen('TracksTab')
const ArtistsTab = placeholderScreen('ArtistsTab')
const AlbumsTab = placeholderScreen('AlbumsTab')

const LibraryTabs = createMaterialTopTabNavigator({
	tabBar: (props) => <LibraryTabBar {...props} />,
	screenOptions: ({ theme }) => ({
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
	}),
	screens: {
		Artists: {
			screen: ArtistsTab,
			options: {
				title: i18n.t('library.tabs.artists'),
				tabBarButtonTestID: 'library-artists-tab-button',
			},
		},
		Albums: {
			screen: AlbumsTab,
			options: {
				title: i18n.t('library.tabs.albums'),
				tabBarButtonTestID: 'library-albums-tab-button',
			},
		},
		Tracks: {
			screen: TracksTab,
			options: {
				title: i18n.t('library.tabs.tracks'),
				tabBarButtonTestID: 'library-tracks-tab-button',
			},
		},
		Playlists: {
			screen: PlaylistsTab,
			options: {
				title: i18n.t('library.tabs.playlists'),
				tabBarButtonTestID: 'library-playlists-tab-button',
			},
		},
	},
})

export default LibraryTabs
