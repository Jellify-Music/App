import type { BaseStackParamList, NativeStackScreenProps } from '../types'

type HomeStackParamList = BaseStackParamList & {
	HomeScreen: undefined

	RecentArtists: undefined
	MostPlayedArtists: undefined
	RecentTracks: undefined
	MostPlayedTracks: undefined
	RecentPlaylists: undefined
}

export type { HomeStackParamList as default }

export type RecentArtistsProps = NativeStackScreenProps<HomeStackParamList, 'RecentArtists'>
export type RecentTracksProps = NativeStackScreenProps<HomeStackParamList, 'RecentTracks'>
export type MostPlayedArtistsProps = NativeStackScreenProps<HomeStackParamList, 'MostPlayedArtists'>
export type MostPlayedTracksProps = NativeStackScreenProps<HomeStackParamList, 'MostPlayedTracks'>
export type RecentPlaylistsProps = NativeStackScreenProps<HomeStackParamList, 'RecentPlaylists'>
