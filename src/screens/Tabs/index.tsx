import type { NavigationProp, ParamListBase } from '@react-navigation/core'
import { createBottomTabNavigator, type TabNavigationOptions } from 'nitro-ui-navigation'
import Miniplayer from '../../components/Miniplayer'
import { useNetworkWatcher } from '../../components/Network/internetConnectionWatcher'
import useIsMiniPlayerActive from '../../hooks/use-mini-player'
import { useTheme } from '../../theme'
import useFont from '../../hooks/use-font'
import SearchStack from '../Search'
import SettingsStack from '../Settings'
import DiscoverStack from '../Discover'
import LibraryStack from '../Library'
import HomeStack from '../Home'
import type TabParamList from './types'
import { useTranslation } from 'react-i18next'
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

export function useTabScreenOptions(): TabNavigationOptions {
	const theme = useTheme()
	const labelFont = useFont(500)

	return {
		animation: 'shift',
		lazy: true,
		tabBarActiveTintColor: theme.primary,
		tabBarInactiveTintColor: theme.borderColor,
		tabBarLabelStyle: { font: labelFont },
		tabBarStyle: { backgroundColor: theme.background },
		sceneStyle: { backgroundColor: theme.background },
		tabBarMinimizeBehavior: 'onScrollDown',
	}
}

export default function Tabs() {
	const { t } = useTranslation()
	const theme = useTheme()
	const isMiniPlayerActive = useIsMiniPlayerActive()
	const screenOptions = useTabScreenOptions()
	useNetworkWatcher()

	// Key forces mini-player to remount when theme changes so colors update
	const themeKey = `${theme.background}-${theme.primary}`

	return (
		<Tab.Navigator
			initialRouteName='HomeTab'
			screenOptions={screenOptions}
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
				component={HomeStack}
				options={{
					title: t('navigation.home'),
					tabBarIcon: JellyfishOutline,
					tabBarSelectedIcon: Jellyfish,
					tabBarButtonTestID: 'home-tab-button',
				}}
			/>
			<Tab.Screen
				name='LibraryTab'
				component={LibraryStack}
				options={{
					title: t('navigation.library'),
					tabBarIcon: MusicBoxMultipleOutline,
					tabBarSelectedIcon: MusicBoxMultiple,
					tabBarButtonTestID: 'library-tab-button',
				}}
			/>
			<Tab.Screen
				name='SearchTab'
				component={SearchStack}
				options={{
					title: t('navigation.search'),
					tabBarIcon: Magnify,
					tabBarButtonTestID: 'search-tab-button',
					role: usesNativeSearchField ? 'search' : undefined,
				}}
			/>
			<Tab.Screen
				name='DiscoverTab'
				component={DiscoverStack}
				options={{
					title: t('navigation.discover'),
					tabBarIcon: Radar,
					tabBarButtonTestID: 'discover-tab-button',
				}}
			/>
			<Tab.Screen
				name='SettingsTab'
				component={SettingsStack}
				options={{
					title: t('navigation.settings'),
					tabBarIcon: CogOutline,
					tabBarSelectedIcon: Cog,
					tabBarButtonTestID: 'settings-tab-button',
				}}
			/>
		</Tab.Navigator>
	)
}
