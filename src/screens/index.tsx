import { useState } from 'react'
import type { InitialState } from '@react-navigation/core'
import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { useColorScheme } from 'nitro-ui-renderer'
import Tabs from './Tabs'
import type { RootStackParamList } from './types'
import { getUser } from '../stores/auth/utils'
import { bottomSheetOptions } from '../utils/navigating/form-sheet'
import navigationRef from './navigation'
import { navigationIntegration } from '../utils/logging/sentry'
import { getJellifyNavTheme } from '../components/theme'
import { useColorPresetSetting, useThemeSetting } from '../stores/settings/app'
import LoginStack from './Login'
import DeletePlaylist from './Library/delete-playlist'
import OtaScreen from './Ota'
import PrivacyPolicyScreen from './PrivacyPolicy'
import { stackScreenLayout } from './screen-layout'
import i18n from '../i18n'

const RootStack = createStackNavigator<RootStackParamList>()

/**
 * The root navigation stack for Jellify. Contains all top level screens, such as the login screen
 * and the main tab navigator, as well as any modals or sheets that can be opened from anywhere in
 * the app (e.g. the player, context menu, filters, etc).
 */
function RootStackNavigator() {
	return (
		<RootStack.Navigator screenLayout={stackScreenLayout}>
			<RootStack.Screen
				name='Login'
				component={LoginStack}
				options={{ headerShown: false }}
			/>
			<RootStack.Screen
				name='Tabs'
				component={Tabs}
				options={{ headerShown: false, gestureEnabled: false }}
			/>
			<RootStack.Screen
				name='DeletePlaylist'
				component={DeletePlaylist}
				options={{
					title: i18n.t('context.deletePlaylist'),
					...bottomSheetOptions,
					headerShown: false,
				}}
			/>
			<RootStack.Screen
				name='PrivacyPolicy'
				component={PrivacyPolicyScreen}
				options={{ headerShown: false, ...bottomSheetOptions }}
			/>
			<RootStack.Screen
				name='Ota'
				component={OtaScreen}
				options={{ headerShown: false, ...bottomSheetOptions }}
			/>
		</RootStack.Navigator>
	)
}

export default function Root(): React.JSX.Element {
	const [theme] = useThemeSetting()
	const [colorPreset] = useColorPresetSetting()

	const isDarkMode = useColorScheme() === 'dark'
	const resolvedMode = theme === 'system' ? (isDarkMode ? 'dark' : 'light') : theme

	// Resolved on mount rather than at module load, since Android can recreate the activity
	// (e.g. after switching app icons) while the JS runtime, and the user's session, live on
	const [initialState] = useState<InitialState>(() => ({
		routes: [{ name: getUser() ? 'Tabs' : 'Login' }],
	}))

	return (
		<NavigationContainer
			ref={navigationRef}
			initialState={initialState}
			onReady={() => navigationIntegration.registerNavigationContainer(navigationRef)}
			theme={getJellifyNavTheme(colorPreset, resolvedMode)}>
			<RootStackNavigator />
		</NavigationContainer>
	)
}
