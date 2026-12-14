import { useEffect, useState } from 'react'
import type { InitialState } from '@react-navigation/core'
import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { useDisplayMode, usePalette } from 'dorisha/theme'
import Tabs from './Tabs'
import type { RootStackParamList } from './types'
import { getUser } from '../stores/auth/utils'
import { bottomSheetOptions, nativeSheetOptions } from '../utils/navigating/form-sheet'
import navigationRef from './navigation'
import { navigationIntegration } from '../utils/logging/sentry'
import { getJellifyNavTheme } from '../components/theme'
import LoginStack from './Login'
import DeletePlaylist from './Library/delete-playlist'
import OtaScreen from './Ota'
import PrivacyPolicyScreen from './PrivacyPolicy'
import { sheetScreenLayout, stackScreenLayout } from './screen-layout'
import i18n from '../i18n'
import PlayerScreen from '../components/Player'
import MultipleArtistsSheet from '../components/Context/multiple-artists'
import ContextSheet from '../components/Context'
import AddToPlaylistSheet from '../components/AddToPlaylist'
import AudioSpecsSheet from '../components/AudioSpecs'
import { bindSheetRoutes } from './sheets'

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
			<RootStack.Screen
				name='Player'
				component={PlayerScreen}
				options={{ ...nativeSheetOptions([1]), sheetGrabberVisible: false }}
			/>
			<RootStack.Screen
				name='MultipleArtists'
				layout={sheetScreenLayout}
				component={MultipleArtistsSheet}
				options={nativeSheetOptions()}
			/>
			<RootStack.Screen
				name='Context'
				layout={sheetScreenLayout}
				component={ContextSheet}
				options={nativeSheetOptions()}
			/>
			<RootStack.Screen
				name='AddToPlaylist'
				component={AddToPlaylistSheet}
				options={nativeSheetOptions([0.85])}
			/>
			<RootStack.Screen
				name='AudioSpecs'
				layout={sheetScreenLayout}
				component={AudioSpecsSheet}
				options={nativeSheetOptions()}
			/>
		</RootStack.Navigator>
	)
}

export default function Root(): React.JSX.Element {
	const colorPreset = usePalette()
	const resolvedMode = useDisplayMode()

	// Resolved on mount rather than at module load, since Android can recreate the activity
	// (e.g. after switching app icons) while the JS runtime, and the user's session, live on
	const [ready, setReady] = useState(false)
	useEffect(() => (ready ? bindSheetRoutes() : undefined), [ready])

	const [initialState] = useState<InitialState>(() => ({
		routes: [{ name: getUser() ? 'Tabs' : 'Login' }],
	}))

	return (
		<NavigationContainer
			ref={navigationRef}
			initialState={initialState}
			onReady={() => {
				navigationIntegration.registerNavigationContainer(navigationRef)
				setReady(true)
			}}
			theme={getJellifyNavTheme(colorPreset, resolvedMode)}>
			<RootStackNavigator />
		</NavigationContainer>
	)
}
