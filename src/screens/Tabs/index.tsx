import React from 'react'
import { Dimensions } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import MaterialDesignIcons from '@react-native-vector-icons/material-design-icons'
import SearchStack from '../Search'
import TabBar from './tab-bar'
import SettingsStack from '../Settings'
import DiscoverStack from '../Discover'
import LibraryStack from '../Library'
import HomeStack from '../Home'
import TabParamList from './types'
import i18n from '../../i18n'

/**
 * Determines the position of the tab bar based on the screen width.
 *
 *
 *
 * @see https://reactnavigation.org/docs/bottom-tab-navigator/#tabbarposition
 */
const tabBarPosition = Dimensions.get('window').width >= 768 ? 'left' : 'bottom'

const Tabs = createBottomTabNavigator<TabParamList>({
	initialRouteName: 'HomeTab',
	screenOptions: {
		animation: 'shift',
		lazy: true,
		tabBarLabelStyle: {
			fontFamily: 'Figtree-Bold',
		},
		tabBarPosition,
	},
	detachInactiveScreens: true,
	tabBar: (props) => <TabBar {...props} />,
	screens: {
		HomeTab: {
			screen: HomeStack,
			options: {
				title: i18n.t('navigation.home'),
				headerShown: false,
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
			screen: LibraryStack,
			options: {
				title: i18n.t('navigation.library'),
				headerShown: false,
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
			screen: SearchStack,
			options: {
				title: i18n.t('navigation.search'),
				headerShown: false,
				tabBarIcon: ({ color, size }) => (
					<MaterialDesignIcons name='magnify' color={color} size={size} />
				),
				tabBarButtonTestID: 'search-tab-button',
			},
		},
		DiscoverTab: {
			screen: DiscoverStack,
			options: {
				title: i18n.t('navigation.discover'),
				headerShown: false,
				tabBarIcon: ({ color, size }) => (
					<MaterialDesignIcons name='radar' color={color} size={size} />
				),
				tabBarButtonTestID: 'discover-tab-button',
			},
		},
		SettingsTab: {
			screen: SettingsStack,
			options: {
				title: i18n.t('navigation.settings'),
				headerShown: false,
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
