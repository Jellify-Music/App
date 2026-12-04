import type { ComponentType, ReactNode } from 'react'
import { useTheme, type ParamListBase } from '@react-navigation/core'
import {
	createBottomTabNavigator as createNitroBottomTabNavigator,
	createStackNavigator,
	type StackNavigationOptions,
	type TabBarProps,
	type TabNavigationOptions,
} from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import {
	createMaterialTopTabNavigator as createTopTabNavigator,
	type MaterialTopTabBarProps,
	type MaterialTopTabNavigationOptions,
} from './material-top-tabs'

/* eslint-disable @typescript-eslint/no-explicit-any */
type ScreenOptions<Options> =
	Options | ((props: { route: any; navigation: any; theme: ReactNavigation.Theme }) => Options)

type StaticScreen<Options> = {
	screen: ComponentType<any>
	options?: ScreenOptions<Options>
}

type StaticConfig<ParamList extends ParamListBase, Options> = {
	initialRouteName?: Extract<keyof ParamList, string>
	screenOptions?: ScreenOptions<Options>
	screens: { [RouteName in keyof ParamList]: StaticScreen<Options> }
}

/** Paints the screen in the theme's background colour, as React Navigation's stack does. */
function withBackground(Screen: ComponentType<any>) {
	return function ScreenWithBackground(props: object) {
		const { colors } = useTheme()
		return (
			<View style={{ background: colors.background }} layout={{ flexGrow: 1 }}>
				<Screen {...props} />
			</View>
		)
	}
}

/* eslint-enable @typescript-eslint/no-explicit-any */

/** React Navigation's static config API on top of NitroUI's navigators. */
export function createNativeStackNavigator<ParamList extends ParamListBase>(
	config: StaticConfig<ParamList, StackNavigationOptions>,
): () => ReactNode {
	const Stack = createStackNavigator<ParamList>()
	const screens = Object.entries(config.screens).map(([name, { screen, options }]) => (
		<Stack.Screen key={name} name={name} component={withBackground(screen)} options={options} />
	))
	return function StaticStack() {
		return (
			<Stack.Navigator
				initialRouteName={config.initialRouteName}
				screenOptions={config.screenOptions}>
				{screens}
			</Stack.Navigator>
		)
	}
}

export function createBottomTabNavigator<ParamList extends ParamListBase>(
	config: StaticConfig<ParamList, TabNavigationOptions> & {
		tabBar?: (props: TabBarProps) => ReactNode
	},
): () => ReactNode {
	const Tab = createNitroBottomTabNavigator<ParamList>()
	const screens = Object.entries(config.screens).map(([name, { screen, options }]) => (
		<Tab.Screen key={name} name={name} component={screen} options={options} />
	))
	return function StaticTabs() {
		return (
			<Tab.Navigator
				initialRouteName={config.initialRouteName}
				screenOptions={config.screenOptions}
				tabBar={config.tabBar}>
				{screens}
			</Tab.Navigator>
		)
	}
}

export function createMaterialTopTabNavigator<ParamList extends ParamListBase>(
	config: StaticConfig<ParamList, MaterialTopTabNavigationOptions> & {
		tabBar?: (props: MaterialTopTabBarProps) => ReactNode
	},
): () => ReactNode {
	const Tab = createTopTabNavigator<ParamList>()
	const screens = Object.entries(config.screens).map(([name, { screen, options }]) => (
		<Tab.Screen key={name} name={name} component={screen} options={options} />
	))
	return function StaticMaterialTopTabs() {
		return (
			<Tab.Navigator
				initialRouteName={config.initialRouteName}
				screenOptions={config.screenOptions}
				tabBar={config.tabBar}>
				{screens}
			</Tab.Navigator>
		)
	}
}
