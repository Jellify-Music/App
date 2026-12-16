import { createStackNavigator } from 'nitro-ui-navigation'
import Settings from '../../components/Settings/component'
import AppearanceScreen from './appearance'
import PlaybackScreen from './playback'
import SignOutModal from './sign-out-modal'
import AboutScreen from '../About'
import StorageManagementScreen from '../Storage'
import AccountScreen from './account'
import GesturesScreen from './gestures'
import PrivacyDeveloperScreen from './privacy-developer'
import LibrarySelectionScreen from './library-selection'
import StorageSelectionModal from './storage-selection-modal'
import type { SettingsStackParamList } from './types'
import { bottomSheetOptions } from '../../utils/navigating/form-sheet'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import i18n from '../../i18n'

const Stack = createStackNavigator<SettingsStackParamList>()

export default function SettingsStack() {
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='Settings'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen name='Settings' component={Settings} options={{ headerShown: false }} />
			<Stack.Screen
				name='LibrarySelection'
				component={LibrarySelectionScreen}
				options={{ title: i18n.t('navigation.selectLibrary') }}
			/>
			<Stack.Screen
				name='SignOut'
				component={SignOutModal}
				options={{ ...bottomSheetOptions, headerShown: false }}
			/>
			<Stack.Screen
				name='StorageManagement'
				component={StorageManagementScreen}
				options={{ title: i18n.t('navigation.storageManagement') }}
			/>
			<Stack.Screen
				name='StorageSelectionReview'
				component={StorageSelectionModal}
				options={{ ...bottomSheetOptions, headerShown: false }}
			/>
			<Stack.Screen
				name='Account'
				component={AccountScreen}
				options={{ title: i18n.t('navigation.account') }}
			/>
			<Stack.Screen
				name='Appearance'
				component={AppearanceScreen}
				options={{ title: i18n.t('settings.sections.appearance') }}
			/>
			<Stack.Screen
				name='Gestures'
				component={GesturesScreen}
				options={{ title: i18n.t('settings.sections.gestures') }}
			/>
			<Stack.Screen
				name='Playback'
				component={PlaybackScreen}
				options={{ title: i18n.t('settings.sections.playback') }}
			/>
			<Stack.Screen
				name='PrivacyDeveloper'
				component={PrivacyDeveloperScreen}
				options={{ title: i18n.t('settings.sections.privacyDeveloper') }}
			/>
			<Stack.Screen
				name='About'
				component={AboutScreen}
				options={{ title: i18n.t('settings.sections.about') }}
			/>
		</Stack.Navigator>
	)
}
