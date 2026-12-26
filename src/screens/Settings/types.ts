import type { NativeStackScreenProps } from '../types'

export type SettingsStackParamList = {
	Settings: undefined
	LibrarySelection: undefined
	StorageManagement: undefined
	StorageSelectionReview: undefined

	Account: undefined
	Appearance: undefined
	ArtistPage: undefined
	Gestures: undefined
	Playback: undefined
	Equalizer: undefined
	PrivacyDeveloper: undefined
	About: undefined
}

export type SettingsProps = NativeStackScreenProps<SettingsStackParamList, 'Settings'>
