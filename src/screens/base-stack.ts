import type { RouteProp } from '@react-navigation/core'
import type { BaseStackParamList } from './types'
import placeholderScreen from './placeholder'
import i18n from '../i18n'

const AlbumScreen = placeholderScreen('Album')
const ArtistScreen = placeholderScreen('Artist')
const PlaylistScreen = placeholderScreen('Playlist')
const TracksScreen = placeholderScreen('Tracks')
const InstantMixScreen = placeholderScreen('InstantMix')

export const BaseStackScreens = {
	Artist: {
		screen: ArtistScreen,
		options: ({
			route,
			theme,
		}: {
			route: RouteProp<BaseStackParamList, 'Artist'>
			theme: ReactNavigation.Theme
		}) => ({
			title: route.params.artist.Name ?? i18n.t('placeholders.unknownArtist'),
			headerTitleStyle: {
				color: theme.colors.background,
			},
		}),
	},
	Album: {
		screen: AlbumScreen,
		options: ({
			route,
			theme,
		}: {
			route: RouteProp<BaseStackParamList, 'Album'>
			theme: ReactNavigation.Theme
		}) => ({
			title: route.params.album.Name ?? i18n.t('placeholders.untitledAlbum'),
			headerTitleStyle: {
				color: theme.colors.background,
			},
		}),
	},
	Playlist: {
		screen: PlaylistScreen,
		options: ({
			route,
			theme,
		}: {
			route: RouteProp<BaseStackParamList, 'Playlist'>
			theme: ReactNavigation.Theme
		}) => ({
			title: route.params.playlist.Name ?? i18n.t('placeholders.untitledPlaylist'),
			headerTitleStyle: {
				color: theme.colors.background,
			},
		}),
	},
	InstantMix: {
		screen: InstantMixScreen,
		options: ({ route }: { route: RouteProp<BaseStackParamList, 'InstantMix'> }) => ({
			title: i18n.t('instantMix.title', {
				name:
					route.params.item.Name ??
					route.params.item.OriginalTitle ??
					i18n.t('placeholders.untitled'),
			}),
		}),
	},
	Tracks: {
		screen: TracksScreen,
		options: {
			title: i18n.t('navigation.tracks'),
		},
	},
}
