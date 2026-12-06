import { createNativeStackNavigator } from '../static'
import placeholderScreen from '../placeholder'
import Settings from '../../components/Settings/component'
import AppearanceScreen from './appearance'
import PlaybackScreen from './playback'
import SignOutModal from './sign-out-modal'
import AboutScreen from '../About'
import AccountScreen from './account'
import GesturesScreen from './gestures'
import PrivacyDeveloperScreen from './privacy-developer'
import LibrarySelectionScreen from './library-selection'
import type { SettingsStackParamList } from './types'
import { bottomSheetOptions } from '../../utils/navigating/form-sheet'
import { stackScreenOptions } from '../navigation'
import i18n from '../../i18n'

const StorageManagementScreen = placeholderScreen('StorageManagement')
const StorageSelectionModal = placeholderScreen('StorageSelectionReview')

const SettingsStack = createNativeStackNavigator<SettingsStackParamList>({
	initialRouteName: 'Settings',
	screenOptions: stackScreenOptions,
	screens: {
		Settings: {
			screen: Settings,
			options: {
				headerShown: false,
			},
		},
		LibrarySelection: {
			screen: LibrarySelectionScreen,
			options: {
				title: i18n.t('navigation.selectLibrary'),
			},
		},
		SignOut: {
			screen: SignOutModal,
			options: {
				...bottomSheetOptions,
				headerShown: false,
			},
		},
		StorageManagement: {
			screen: StorageManagementScreen,
			options: {
				title: i18n.t('navigation.storageManagement'),
			},
		},
		StorageSelectionReview: {
			screen: StorageSelectionModal,
			options: {
				...bottomSheetOptions,
				headerShown: false,
			},
		},
		Account: {
			screen: AccountScreen,
			options: {
				title: i18n.t('navigation.account'),
			},
		},
		Appearance: {
			screen: AppearanceScreen,
			options: {
				title: i18n.t('settings.sections.appearance'),
			},
		},
		Gestures: {
			screen: GesturesScreen,
			options: {
				title: i18n.t('settings.sections.gestures'),
			},
		},
		Playback: {
			screen: PlaybackScreen,
			options: {
				title: i18n.t('settings.sections.playback'),
			},
		},
		PrivacyDeveloper: {
			screen: PrivacyDeveloperScreen,
			options: {
				title: i18n.t('settings.sections.privacyDeveloper'),
			},
		},
		About: {
			screen: AboutScreen,
			options: {
				title: i18n.t('settings.sections.about'),
			},
		},
	},
})

export default SettingsStack
