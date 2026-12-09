import { IconGlyph } from '../../components/Global/components/icon'
import type { MaterialDesignIconsIconName } from '../../theme/icon-glyph'
import { createBottomTabNavigator } from 'nitro-ui-navigation'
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
	return <IconGlyph name={name} size={size} color={color} />
}

const Tab = createBottomTabNavigator<TabParamList>()

const HomeTab = withShiftTransition(HomeStack)
const LibraryTab = withShiftTransition(LibraryStack)
const SearchTab = withShiftTransition(SearchStack)
const DiscoverTab = withShiftTransition(DiscoverStack)
const SettingsTab = withShiftTransition(SettingsStack)

export default function Tabs() {
	return (
		<Tab.Navigator
			initialRouteName='HomeTab'
			screenOptions={{ lazy: true }}
			tabBar={(props) => <TabBar {...props} />}>
			<Tab.Screen
				name='HomeTab'
				component={HomeTab}
				options={{
					title: i18n.t('navigation.home'),
					tabBarIcon: ({ color, size, focused }) => (
						<MaterialDesignIcons
							name={`jellyfish${!focused ? '-outline' : ''}`}
							color={color}
							size={size}
						/>
					),
					tabBarButtonTestID: 'home-tab-button',
				}}
			/>
			<Tab.Screen
				name='LibraryTab'
				component={LibraryTab}
				options={{
					title: i18n.t('navigation.library'),
					tabBarIcon: ({ color, size, focused }) => (
						<MaterialDesignIcons
							name={`music-box-multiple${!focused ? '-outline' : ''}`}
							color={color}
							size={size}
						/>
					),
					tabBarButtonTestID: 'library-tab-button',
				}}
			/>
			<Tab.Screen
				name='SearchTab'
				component={SearchTab}
				options={{
					title: i18n.t('navigation.search'),
					tabBarIcon: ({ color, size }) => (
						<MaterialDesignIcons name='magnify' color={color} size={size} />
					),
					tabBarButtonTestID: 'search-tab-button',
				}}
			/>
			<Tab.Screen
				name='DiscoverTab'
				component={DiscoverTab}
				options={{
					title: i18n.t('navigation.discover'),
					tabBarIcon: ({ color, size }) => (
						<MaterialDesignIcons name='radar' color={color} size={size} />
					),
					tabBarButtonTestID: 'discover-tab-button',
				}}
			/>
			<Tab.Screen
				name='SettingsTab'
				component={SettingsTab}
				options={{
					title: i18n.t('navigation.settings'),
					tabBarIcon: ({ color, size, focused }) => (
						<MaterialDesignIcons
							name={`cog${!focused ? '-outline' : ''}`}
							color={color}
							size={size}
						/>
					),
					tabBarButtonTestID: 'settings-tab-button',
				}}
			/>
		</Tab.Navigator>
	)
}
