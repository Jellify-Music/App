import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { NavigatorScreenParams } from '@react-navigation/core'
import type { FetchNextPageOptions, InfiniteData } from '@tanstack/react-query'
import type { BaseStackParamList, NativeStackScreenProps } from '../types'

type LibraryStackParamList = BaseStackParamList & {
	LibraryScreen: NavigatorScreenParams<BaseStackParamList> | undefined
	AddPlaylist: undefined
	GeneratePlaylist: undefined
	DeletePlaylist: {
		playlist: BaseItemDto
		onDelete: () => void
	}
	Filters: {
		currentTab?: 'Tracks' | 'Albums' | 'Artists'
	}

	SortOptions: {
		currentTab?: 'Tracks' | 'Albums' | 'Artists'
	}

	GenreSelection: undefined
	YearSelection: { tab?: 'Tracks' | 'Albums' }
}

export type { LibraryStackParamList as default }

export type LibraryScreenProps = NativeStackScreenProps<LibraryStackParamList, 'LibraryScreen'>
export type LibraryArtistProps = NativeStackScreenProps<LibraryStackParamList, 'Artist'>
export type LibraryAlbumProps = NativeStackScreenProps<LibraryStackParamList, 'Album'>

export type LibraryAddPlaylistProps = NativeStackScreenProps<LibraryStackParamList, 'AddPlaylist'>
export type LibraryGeneratePlaylistProps = NativeStackScreenProps<
	LibraryStackParamList,
	'GeneratePlaylist'
>
export type LibraryDeletePlaylistProps = NativeStackScreenProps<
	LibraryStackParamList,
	'DeletePlaylist'
>

export type FiltersProps = NativeStackScreenProps<LibraryStackParamList, 'Filters'>
export type SortOptionsProps = NativeStackScreenProps<LibraryStackParamList, 'SortOptions'>
export type GenreSelectionProps = NativeStackScreenProps<LibraryStackParamList, 'GenreSelection'>
export type YearSelectionProps = NativeStackScreenProps<LibraryStackParamList, 'YearSelection'>

export type GenresProps = {
	genres: InfiniteData<BaseItemDto[], unknown> | undefined
	fetchNextPage: (options?: FetchNextPageOptions | undefined) => void
	hasNextPage: boolean
	isPending: boolean
	isFetchingNextPage: boolean
}
