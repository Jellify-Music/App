import type { RouteProp } from '@react-navigation/core'
import type { BaseStackParamList } from './types'
import placeholderScreen from './placeholder'
import i18n from '../i18n'

const AlbumScreen = placeholderScreen('Album')
const ArtistScreen = placeholderScreen('Artist')
const PlaylistScreen = placeholderScreen('Playlist')
const TracksScreen = placeholderScreen('Tracks')
const InstantMixScreen = placeholderScreen('InstantMix')

// TODO(#213): Artist, Album and Playlist header titles in the background colour.
export const BaseStackScreens = {
	Artist: {
		screen: ArtistScreen,
		options: ({ route }: { route: RouteProp<BaseStackParamList, 'Artist'> }) => ({
			title: route.params.artist.Name ?? i18n.t('placeholders.unknownArtist'),
		}),
	},
	Album: {
		screen: AlbumScreen,
		options: ({ route }: { route: RouteProp<BaseStackParamList, 'Album'> }) => ({
			title: route.params.album.Name ?? i18n.t('placeholders.untitledAlbum'),
		}),
	},
	Playlist: {
		screen: PlaylistScreen,
		options: ({ route }: { route: RouteProp<BaseStackParamList, 'Playlist'> }) => ({
			title: route.params.playlist.Name ?? i18n.t('placeholders.untitledPlaylist'),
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
