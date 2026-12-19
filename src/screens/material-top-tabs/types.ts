import type { ReactNode } from 'react'
import type {
	Descriptor,
	NavigationHelpers,
	NavigationProp,
	ParamListBase,
	RouteProp,
	TabNavigationState,
} from '@react-navigation/core'
import type { TabActionHelpers } from '@react-navigation/core'
import type { AnimatedValue } from '../../components/Global/utils/Animated'
import type { IndicatorStyle } from './pager-math'

export type MaterialTopTabNavigationOptions = {
	title?: string
	tabBarLabel?:
		string | ((props: { focused: boolean; color: string; children: string }) => ReactNode)
	tabBarShowLabel?: boolean
	tabBarButtonTestID?: string
	tabBarAccessibilityLabel?: string
	tabBarActiveTintColor?: string
	tabBarInactiveTintColor?: string
	tabBarPressOpacity?: number
	tabBarLabelStyle?: { fontSize?: number; fontFamily?: string }
	tabBarStyle?: { backgroundColor?: string }
	tabBarIndicatorStyle?: IndicatorStyle
	swipeEnabled?: boolean
	animationEnabled?: boolean
	lazy?: boolean
	lazyPreloadDistance?: number
	lazyPlaceholder?: () => ReactNode
	sceneStyle?: { backgroundColor?: string }
}

export type MaterialTopTabEventMap = {
	tabPress: {
		data: { behavior: { scrollToTop: boolean; popToTop: boolean } }
		canPreventDefault: true
	}
	swipeStart: { data: undefined }
	swipeEnd: { data: undefined }
}

export type MaterialTopTabNavigationProp<
	ParamList extends ParamListBase,
	RouteName extends keyof ParamList = keyof ParamList,
> = NavigationProp<
	ParamList,
	RouteName,
	undefined,
	TabNavigationState<ParamList>,
	MaterialTopTabNavigationOptions,
	MaterialTopTabEventMap
> &
	TabActionHelpers<ParamList>

export type MaterialTopTabDescriptor = Descriptor<
	MaterialTopTabNavigationOptions,
	MaterialTopTabNavigationProp<ParamListBase>,
	RouteProp<ParamListBase>
>

export type MaterialTopTabBarProps<ParamList extends ParamListBase = ParamListBase> = {
	state: TabNavigationState<ParamList>
	navigation: NavigationHelpers<ParamList, MaterialTopTabEventMap>
	descriptors: Record<string, MaterialTopTabDescriptor>
	position: AnimatedValue
	jumpTo: (key: string) => void
}
