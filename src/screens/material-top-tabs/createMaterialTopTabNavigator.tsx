import { useEffect, type ReactNode } from 'react'
import { Platform } from 'nitro-ui-core'
import {
	createNavigatorFactory,
	useNavigationBuilder,
	type DefaultNavigatorOptions,
	type NavigationProp,
	type ParamListBase,
	type TabNavigationState,
	type TypedNavigator,
} from '@react-navigation/core'
import { TabRouter, type TabActionHelpers, type TabRouterOptions } from '@react-navigation/core'
import { MaterialTopTabView } from './MaterialTopTabView'
import type {
	MaterialTopTabBarProps,
	MaterialTopTabEventMap,
	MaterialTopTabNavigationOptions,
	MaterialTopTabNavigationProp,
} from './types'

type NavigatorProps = DefaultNavigatorOptions<
	ParamListBase,
	undefined,
	TabNavigationState<ParamListBase>,
	MaterialTopTabNavigationOptions,
	MaterialTopTabEventMap,
	MaterialTopTabNavigationProp<ParamListBase>
> &
	TabRouterOptions & {
		tabBar?: (props: MaterialTopTabBarProps) => ReactNode
	}

function MaterialTopTabNavigator({ tabBar, ...rest }: NavigatorProps) {
	const { state, descriptors, navigation, render } = useNavigationBuilder<
		TabNavigationState<ParamListBase>,
		TabRouterOptions,
		TabActionHelpers<ParamListBase>,
		MaterialTopTabNavigationOptions,
		MaterialTopTabEventMap
	>(TabRouter, rest)
	const firstRoute = state.routes[0]
	const offFirstRoute = state.index !== 0

	useEffect(() => {
		if (Platform.OS !== 'android') return
		const parent = navigation.getParent<NavigationProp<ParamListBase> | undefined>()
		if (parent === undefined || firstRoute === undefined) return
		const onAndroidBackPress = offFirstRoute
			? () => navigation.navigate(firstRoute.name)
			: undefined
		parent.setOptions({ onAndroidBackPress })
	}, [navigation, offFirstRoute, firstRoute])

	return render(
		<MaterialTopTabView
			tabBar={tabBar}
			state={state}
			navigation={navigation}
			descriptors={descriptors}
		/>,
	)
}

type TabTypeBag<ParamList extends ParamListBase> = {
	ParamList: ParamList
	NavigatorID: undefined
	State: TabNavigationState<ParamList>
	ScreenOptions: MaterialTopTabNavigationOptions
	EventMap: MaterialTopTabEventMap
	NavigationList: {
		[RouteName in keyof ParamList]: MaterialTopTabNavigationProp<ParamList, RouteName>
	}
	Navigator: typeof MaterialTopTabNavigator
}

export const createMaterialTopTabNavigator: <ParamList extends ParamListBase>() => TypedNavigator<
	TabTypeBag<ParamList>
> = createNavigatorFactory(MaterialTopTabNavigator)
