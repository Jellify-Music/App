import { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client/models'
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack'
import { UseInfiniteQueryResult } from '@tanstack/react-query'
import { NavigatorScreenParams } from '@react-navigation/native'
import TabParamList from './Tabs/types'
import LoginStackParamList from './Login/types'
import { LibrarySectionListData } from '../components/Global/types'

export type BaseStackParamList = {
	Artist: {
		artist: BaseItemDto
	}

	Album: {
		album: BaseItemDto
	}

	Playlist: {
		playlist: BaseItemDto
		canEdit?: boolean | undefined
	}

	InstantMix: {
		item: BaseItemDto
	}

	Tracks: {
		tracksInfiniteQuery: UseInfiniteQueryResult<(BaseItemDto | LibrarySectionListData)[], Error>
		showAlphabeticalSelector?: boolean
	}
}

export type StackNavigation = Pick<
	NativeStackNavigationProp<BaseStackParamList>,
	'navigate' | 'dispatch'
>

export type ArtistProps = NativeStackScreenProps<BaseStackParamList, 'Artist'>
export type AlbumProps = NativeStackScreenProps<BaseStackParamList, 'Album'>
export type PlaylistProps = NativeStackNavigationProp<BaseStackParamList, 'Playlist'>
export type TracksProps = NativeStackScreenProps<BaseStackParamList, 'Tracks'>
export type InstantMixProps = NativeStackScreenProps<BaseStackParamList, 'InstantMix'>

export type RootStackParamList = {
	Login: NavigatorScreenParams<LoginStackParamList>
	Tabs: NavigatorScreenParams<TabParamList> | undefined

	AddToPlaylist: {
		tracks: BaseItemDto[]
		source?: BaseItemDto
	}

	AudioSpecs: {
		item: BaseItemDto
		streamingMediaSourceInfo?: MediaSourceInfo
		downloadedMediaSourceInfo?: MediaSourceInfo
	}

	DeletePlaylist: {
		playlist: BaseItemDto
		onDelete: () => void
	}

	PrivacyPolicy: undefined

	Ota: { pullRequest?: boolean } | undefined
}

export type LoginProps = NativeStackNavigationProp<RootStackParamList, 'Login'>
export type TabProps = NativeStackScreenProps<RootStackParamList, 'Tabs'>
export type AddToPlaylistProps = NativeStackScreenProps<RootStackParamList, 'AddToPlaylist'>
export type AudioSpecsProps = NativeStackScreenProps<RootStackParamList, 'AudioSpecs'>

export type PrivacyPolicyProps = NativeStackScreenProps<RootStackParamList, 'PrivacyPolicy'>
export type OtaProps = NativeStackScreenProps<RootStackParamList, 'Ota'>
