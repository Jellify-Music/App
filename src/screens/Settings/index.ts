import { createNativeStackNavigator } from '../static'
import placeholderScreen from '../placeholder'
import Settings from '../../components/Settings/component'
import type { SettingsStackParamList } from './types'
import { bottomSheetOptions } from '../../utils/navigating/form-sheet'
import { stackScreenOptions } from '../navigation'
import i18n from '../../i18n'

// TODO(#10): sign out sheet.
const SignOutModal = placeholderScreen('SignOut')
// TODO(#8): Select Library screen.
const LibrarySelectionScreen = placeholderScreen('LibrarySelection')
// TODO(#70): Storage Management screen.
const StorageManagementScreen = placeholderScreen('StorageManagement')
// TODO(#69): storage selection review sheet.
const StorageSelectionModal = placeholderScreen('StorageSelectionReview')
// TODO(#9): Account screen.
const AccountScreen = placeholderScreen('Account')
// TODO(#67): About screen.
const AboutScreen = placeholderScreen('About')
// TODO(#66): Privacy & Developer screen.
const PrivacyDeveloperScreen = placeholderScreen('PrivacyDeveloper')
// TODO(#65): Playback screen.
const PlaybackScreen = placeholderScreen('Playback')
// TODO(#64): Gestures screen.
const GesturesScreen = placeholderScreen('Gestures')
// TODO(#62): Appearance screen.
const AppearanceScreen = placeholderScreen('Appearance')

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
