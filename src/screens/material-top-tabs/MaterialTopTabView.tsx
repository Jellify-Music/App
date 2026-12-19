import { CommonActions, useTheme } from '@react-navigation/core'
import type { NavigationHelpers, ParamListBase, TabNavigationState } from '@react-navigation/core'
import type { ReactNode } from 'react'
import { MaterialTopTabBar } from './MaterialTopTabBar'
import { TabView, type SceneRendererProps } from './TabView'
import type {
	MaterialTopTabBarProps,
	MaterialTopTabDescriptor,
	MaterialTopTabEventMap,
} from './types'

export type MaterialTopTabViewProps = {
	state: TabNavigationState<ParamListBase>
	navigation: NavigationHelpers<ParamListBase, MaterialTopTabEventMap>
	descriptors: Record<string, MaterialTopTabDescriptor>
	tabBar?: (props: MaterialTopTabBarProps) => ReactNode
}

const renderTabBarDefault = (props: MaterialTopTabBarProps) => <MaterialTopTabBar {...props} />

export function MaterialTopTabView({
	tabBar = renderTabBarDefault,
	state,
	navigation,
	descriptors,
}: MaterialTopTabViewProps) {
	const { colors } = useTheme()
	const focusedRoute = state.routes[state.index]
	const focusedOptions =
		focusedRoute === undefined ? {} : (descriptors[focusedRoute.key]?.options ?? {})

	return (
		<TabView
			navigationState={state}
			onIndexChange={(index) => {
				const route = state.routes[index]
				if (route === undefined) return
				navigation.dispatch({
					...CommonActions.navigate(route.name, route.params),
					target: state.key,
				})
			}}
			renderScene={({ route }) => descriptors[route.key]?.render() ?? null}
			renderTabBar={({ position, jumpTo }: SceneRendererProps) =>
				tabBar({ position, jumpTo, state, navigation, descriptors })
			}
			renderLazyPlaceholder={({ route }) =>
				descriptors[route.key]?.options.lazyPlaceholder?.() ?? null
			}
			lazy={({ route }) =>
				descriptors[route.key]?.options.lazy === true &&
				!state.preloadedRouteKeys.includes(route.key)
			}
			lazyPreloadDistance={focusedOptions.lazyPreloadDistance}
			swipeEnabled={focusedOptions.swipeEnabled}
			animationEnabled={focusedOptions.animationEnabled}
			onSwipeStart={() => navigation.emit({ type: 'swipeStart' })}
			onSwipeEnd={() => navigation.emit({ type: 'swipeEnd' })}
			sceneStyle={(route) => ({
				backgroundColor:
					descriptors[route.key]?.options.sceneStyle?.backgroundColor ??
					colors.background,
			})}
		/>
	)
}
