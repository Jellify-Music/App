import type { NavigationProp, ParamListBase } from '@react-navigation/core'
import { createBottomTabNavigator } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import Miniplayer from '../../components/Miniplayer'
import InternetConnectionWatcher from '../../components/Network/internetConnectionWatcher'
import useIsMiniPlayerActive from '../../hooks/use-mini-player'
import { useTheme } from '../../theme'
import SearchStack from '../Search'
import SettingsStack from '../Settings'
import DiscoverStack from '../Discover'
import LibraryStack from '../Library'
import HomeStack from '../Home'
import type TabParamList from './types'
import i18n from '../../i18n'
import { withShiftTransition } from './shift-transition'
import { usesNativeSearchField } from '../../components/Search/native-search-field'
import Jellyfish from '@nitro-ui-vector-icons/material-design-icons/svg/jellyfish.svg'
import JellyfishOutline from '@nitro-ui-vector-icons/material-design-icons/svg/jellyfish-outline.svg'
import MusicBoxMultiple from '@nitro-ui-vector-icons/material-design-icons/svg/music-box-multiple.svg'
import MusicBoxMultipleOutline from '@nitro-ui-vector-icons/material-design-icons/svg/music-box-multiple-outline.svg'
import Magnify from '@nitro-ui-vector-icons/material-design-icons/svg/magnify.svg'
import Radar from '@nitro-ui-vector-icons/material-design-icons/svg/radar.svg'
import Cog from '@nitro-ui-vector-icons/material-design-icons/svg/cog.svg'
import CogOutline from '@nitro-ui-vector-icons/material-design-icons/svg/cog-outline.svg'

const Tab = createBottomTabNavigator<TabParamList>()

const HomeTab = withShiftTransition(HomeStack)
const LibraryTab = withShiftTransition(LibraryStack)
const SearchTab = withShiftTransition(SearchStack)
const DiscoverTab = withShiftTransition(DiscoverStack)
const SettingsTab = withShiftTransition(SettingsStack)

export default function Tabs() {
	const theme = useTheme()
	const isMiniPlayerActive = useIsMiniPlayerActive()

	// Key forces mini-player to remount when theme changes so colors update
	const themeKey = `${theme.background}-${theme.primary}`

	return (
		<Tab.Navigator
			initialRouteName='HomeTab'
			screenOptions={{
				lazy: true,
				tabBarActiveTintColor: theme.primary,
				tabBarInactiveTintColor: theme.borderColor,
				tabBarStyle: { backgroundColor: theme.background },
				sceneStyle: { backgroundColor: theme.background },
				tabBarMinimizeBehavior: 'onScrollDown',
			}}
			screenLayout={({ children, navigation }) => (
				<View layout={{ flex: 1 }}>
					{children}
					{navigation.isFocused() ? <InternetConnectionWatcher /> : null}
				</View>
			)}
			screenListeners={({ navigation, route }) => ({
				focus: () => {
					const parent = navigation.getParent<NavigationProp<ParamListBase> | undefined>()
					if (parent === undefined) return
					const onAndroidBackPress =
						route.name !== 'HomeTab'
							? () => navigation.navigate('HomeTab')
							: parent.canGoBack()
								? () => parent.goBack()
								: undefined
					parent.setOptions({ onAndroidBackPress })
				},
			})}
			bottomAccessory={
				isMiniPlayerActive
					? ({ placement }) => <Miniplayer key={themeKey} placement={placement} />
					: undefined
			}>
			<Tab.Screen
				name='HomeTab'
				component={HomeTab}
				options={{
					title: i18n.t('navigation.home'),
					tabBarIcon: JellyfishOutline,
					tabBarSelectedIcon: Jellyfish,
					tabBarButtonTestID: 'home-tab-button',
				}}
			/>
			<Tab.Screen
				name='LibraryTab'
				component={LibraryTab}
				options={{
					title: i18n.t('navigation.library'),
					tabBarIcon: MusicBoxMultipleOutline,
					tabBarSelectedIcon: MusicBoxMultiple,
					tabBarButtonTestID: 'library-tab-button',
				}}
			/>
			<Tab.Screen
				name='SearchTab'
				component={SearchTab}
				options={{
					title: i18n.t('navigation.search'),
					tabBarIcon: Magnify,
					tabBarButtonTestID: 'search-tab-button',
					role: usesNativeSearchField ? 'search' : undefined,
				}}
			/>
			<Tab.Screen
				name='DiscoverTab'
				component={DiscoverTab}
				options={{
					title: i18n.t('navigation.discover'),
					tabBarIcon: Radar,
					tabBarButtonTestID: 'discover-tab-button',
				}}
			/>
			<Tab.Screen
				name='SettingsTab'
				component={SettingsTab}
				options={{
					title: i18n.t('navigation.settings'),
					tabBarIcon: CogOutline,
					tabBarSelectedIcon: Cog,
					tabBarButtonTestID: 'settings-tab-button',
				}}
			/>
		</Tab.Navigator>
	)
}
