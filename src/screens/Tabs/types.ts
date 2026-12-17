import type { NavigatorScreenParams, ParamListBase, RouteProp } from '@react-navigation/core'
import type { TabNavigationProp } from 'nitro-ui-navigation'
import type LibraryStackParamList from '../Library/types'

type TabParamList = {
	HomeTab: undefined
	LibraryTab: undefined | NavigatorScreenParams<LibraryStackParamList>
	SearchTab: undefined
	DiscoverTab: undefined
	SettingsTab: undefined
}

type BottomTabScreenProps<
	ParamList extends ParamListBase,
	RouteName extends keyof ParamList = keyof ParamList,
> = {
	navigation: TabNavigationProp<ParamList, RouteName>
	route: RouteProp<ParamList, RouteName>
}

export type HomeTabProps = BottomTabScreenProps<TabParamList, 'HomeTab'>
export type LibraryTabProps = BottomTabScreenProps<TabParamList, 'LibraryTab'>

export type { TabParamList as default }
