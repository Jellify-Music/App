import { Text } from 'nitro-ui-renderer'
import mdiFont from '../../../assets/fonts/MaterialDesignIcons.ttf'
import { resolveGlyph, type MaterialDesignIconsIconName } from '../../theme/icon-glyph'
import { createBottomTabNavigator } from '../static'
import SearchStack from '../Search'
import TabBar from './tab-bar'
import SettingsStack from '../Settings'
import DiscoverStack from '../Discover'
import LibraryStack from '../Library'
import HomeStack from '../Home'
import type TabParamList from './types'
import i18n from '../../i18n'
import { withShiftTransition } from './shift-transition'

function MaterialDesignIcons({
	name,
	color,
	size,
}: {
	name: MaterialDesignIconsIconName
	color: string
	size: number
}) {
	return (
		<Text font={mdiFont} fontSize={size} color={color} textAlign='center'>
			{resolveGlyph(name)}
		</Text>
	)
}

const Tabs = createBottomTabNavigator<TabParamList>({
	initialRouteName: 'HomeTab',
	screenOptions: {
		lazy: true,
	},
	tabBar: (props) => <TabBar {...props} />,
	screens: {
		HomeTab: {
			screen: withShiftTransition(HomeStack),
			options: {
				title: i18n.t('navigation.home'),
				tabBarIcon: ({ color, size, focused }) => (
					<MaterialDesignIcons
						name={`jellyfish${!focused ? '-outline' : ''}`}
						color={color}
						size={size}
					/>
				),
				tabBarButtonTestID: 'home-tab-button',
			},
		},
		LibraryTab: {
			screen: withShiftTransition(LibraryStack),
			options: {
				title: i18n.t('navigation.library'),
				tabBarIcon: ({ color, size, focused }) => (
					<MaterialDesignIcons
						name={`music-box-multiple${!focused ? '-outline' : ''}`}
						color={color}
						size={size}
					/>
				),
				tabBarButtonTestID: 'library-tab-button',
			},
		},
		SearchTab: {
			screen: withShiftTransition(SearchStack),
			options: {
				title: i18n.t('navigation.search'),
				tabBarIcon: ({ color, size }) => (
					<MaterialDesignIcons name='magnify' color={color} size={size} />
				),
				tabBarButtonTestID: 'search-tab-button',
			},
		},
		DiscoverTab: {
			screen: withShiftTransition(DiscoverStack),
			options: {
				title: i18n.t('navigation.discover'),
				tabBarIcon: ({ color, size }) => (
					<MaterialDesignIcons name='radar' color={color} size={size} />
				),
				tabBarButtonTestID: 'discover-tab-button',
			},
		},
		SettingsTab: {
			screen: withShiftTransition(SettingsStack),
			options: {
				title: i18n.t('navigation.settings'),
				tabBarIcon: ({ color, size, focused }) => (
					<MaterialDesignIcons
						name={`cog${!focused ? '-outline' : ''}`}
						color={color}
						size={size}
					/>
				),
				tabBarButtonTestID: 'settings-tab-button',
			},
		},
	},
})

export default Tabs
