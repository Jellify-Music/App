import { CommonActions, RouteProp, TabActions } from '@react-navigation/native'
import navigationRef from '../../../screens/navigation'
import { BaseStackParamList } from '@/src/screens/types'
import usePlayerStore from '../../../stores/player'
import { closeContextSheet } from '../../../stores/context'

export default function goToScreenFromContextSheet(
	screenName: keyof BaseStackParamList,
	params: Pick<
		RouteProp<BaseStackParamList, typeof screenName>['params'],
		keyof RouteProp<BaseStackParamList, typeof screenName>['params']
	>,
) {
	if (!navigationRef.isReady()) return

	closeContextSheet()

	// Dismiss player sheet
	usePlayerStore.getState().setPlayerOpen(false)

	const state = navigationRef.getRootState()
	const tabsRoute = state?.routes.find((r) => r.name === 'Tabs')

	if (tabsRoute && tabsRoute.state && typeof tabsRoute.state.index === 'number') {
		const tabsState = tabsRoute.state
		const activeTabIndex = tabsState.index
		const activeTabName = tabsState.routes[activeTabIndex!]?.name

		// If we are in Settings, we want to jump to Library
		if (activeTabName === 'SettingsTab') {
			navigationRef.dispatch(TabActions.jumpTo('LibraryTab'))
			requestAnimationFrame(() => {
				navigationRef.dispatch(CommonActions.navigate(screenName, params))
			})
		} else {
			// For Home, Library, Search, Discover - they all have the screen in their stack
			requestAnimationFrame(() => {
				navigationRef.dispatch(CommonActions.navigate(screenName, params))
			})
		}
	} else {
		requestAnimationFrame(() => {
			navigationRef.dispatch(CommonActions.navigate(screenName, params))
		})
	}
}
