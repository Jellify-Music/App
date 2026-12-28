import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { NavigatorScreenParams, ParamListBase, RouteProp } from '@react-navigation/core'
import type { StackNavigationProp } from 'nitro-ui-navigation'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import type TabParamList from './Tabs/types'
import type LoginStackParamList from './Login/types'
import type { LibrarySectionListData } from '../components/Global/types'
import type { NavigationTheme } from '../components/theme'

export type NativeStackNavigationProp<
	ParamList extends ParamListBase,
	RouteName extends keyof ParamList = keyof ParamList,
> = StackNavigationProp<ParamList, RouteName>

export type NativeStackScreenProps<
	ParamList extends ParamListBase,
	RouteName extends keyof ParamList = keyof ParamList,
> = {
	navigation: StackNavigationProp<ParamList, RouteName>
	route: RouteProp<ParamList, RouteName>
}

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

	Genre: {
		genre: BaseItemDto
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
export type GenreProps = NativeStackScreenProps<BaseStackParamList, 'Genre'>

export type RootStackParamList = {
	Login: NavigatorScreenParams<LoginStackParamList>
	Tabs: NavigatorScreenParams<TabParamList> | undefined

	PrivacyPolicy: undefined

	Ota: { pullRequest?: boolean } | undefined

	Player: undefined
	MultipleArtists: undefined
	AddToPlaylist: undefined
	AudioSpecs: undefined
}

export type LoginProps = NativeStackNavigationProp<RootStackParamList, 'Login'>
export type TabProps = NativeStackScreenProps<RootStackParamList, 'Tabs'>

export type PrivacyPolicyProps = NativeStackScreenProps<RootStackParamList, 'PrivacyPolicy'>
export type OtaProps = NativeStackScreenProps<RootStackParamList, 'Ota'>

declare module '@react-navigation/core' {
	interface Theme extends NavigationTheme {}
}
