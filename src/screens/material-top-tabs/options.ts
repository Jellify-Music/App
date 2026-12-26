import type { MaterialTopTabNavigationOptions } from './types'

/** How the app's top tab bars look: the Library's and the artist page's. */
export const appTabBarOptions = (colors: {
	primary: string
	border: string
	background: string
}): MaterialTopTabNavigationOptions => ({
	tabBarIndicatorStyle: {
		borderBottomWidth: 4,
		borderBottomColor: colors.primary,
	},
	tabBarActiveTintColor: colors.primary,
	tabBarInactiveTintColor: colors.border,
	tabBarStyle: {
		backgroundColor: colors.background,
	},
	tabBarLabelStyle: {
		fontSize: 14,
		fontFamily: 'Figtree-Bold',
	},
	tabBarPressOpacity: 0.5,
})
