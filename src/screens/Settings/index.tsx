import { createStackNavigator } from 'nitro-ui-navigation'
import Settings from '../../components/Settings/component'
import AppearanceScreen from './appearance'
import ArtistPageScreen from './artist-page'
import PlaybackScreen from './playback'
import EqualizerScreen from '../../components/Equalizer'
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
import { useTranslation } from 'react-i18next'

const Stack = createStackNavigator<SettingsStackParamList>()

export default function SettingsStack() {
	const { t } = useTranslation()
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='Settings'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='Settings'
				component={Settings}
				options={{ title: t('navigation.settings'), headerShown: false }}
			/>
			<Stack.Screen
				name='LibrarySelection'
				component={LibrarySelectionScreen}
				options={{ title: t('navigation.selectLibrary') }}
			/>
			<Stack.Screen
				name='StorageManagement'
				component={StorageManagementScreen}
				options={{ title: t('navigation.storageManagement') }}
			/>
			<Stack.Screen
				name='StorageSelectionReview'
				component={StorageSelectionModal}
				options={{ ...bottomSheetOptions, headerShown: false }}
			/>
			<Stack.Screen
				name='Account'
				component={AccountScreen}
				options={{ title: t('navigation.account') }}
			/>
			<Stack.Screen
				name='Appearance'
				component={AppearanceScreen}
				options={{ title: t('settings.sections.appearance') }}
			/>
			<Stack.Screen
				name='ArtistPage'
				component={ArtistPageScreen}
				options={{ title: t('settings.artistPage.title') }}
			/>
			<Stack.Screen
				name='Gestures'
				component={GesturesScreen}
				options={{ title: t('settings.sections.gestures') }}
			/>
			<Stack.Screen
				name='Playback'
				component={PlaybackScreen}
				options={{ title: t('settings.sections.playback') }}
			/>
			<Stack.Screen
				name='Equalizer'
				component={EqualizerScreen}
				options={{ title: t('settings.sections.equalizer') }}
			/>
			<Stack.Screen
				name='PrivacyDeveloper'
				component={PrivacyDeveloperScreen}
				options={{ title: t('settings.sections.privacyDeveloper') }}
			/>
			<Stack.Screen
				name='About'
				component={AboutScreen}
				options={{ title: t('settings.sections.about') }}
			/>
		</Stack.Navigator>
	)
}
