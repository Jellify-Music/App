import type { ReactNode } from 'react'
import {
	createNavigatorFactory,
	useNavigationBuilder,
	type DefaultNavigatorOptions,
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
