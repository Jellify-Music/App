import type { RouteProp } from '@react-navigation/core'
import type { createStackNavigator } from 'nitro-ui-navigation'
import type { BaseStackParamList } from './types'
import AlbumScreen from './Album'
import i18n from '../i18n'
import TracksScreen from './Tracks'
import { PlaylistScreen } from './Playlist'
import ArtistScreen from './Artist'
import InstantMixScreen from './InstantMix'
import GenreScreen from './Genre'

export const BaseStackOptions = {
	Artist: ({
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
	Album: ({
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
	Playlist: ({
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
	InstantMix: ({ route }: { route: RouteProp<BaseStackParamList, 'InstantMix'> }) => ({
		title: i18n.t('instantMix.title', {
			name:
				route.params.item.Name ??
				route.params.item.OriginalTitle ??
				i18n.t('placeholders.untitled'),
		}),
	}),
	Genre: ({ route }: { route: RouteProp<BaseStackParamList, 'Genre'> }) => ({
		title: route.params.genre.Name ?? i18n.t('placeholders.untitled'),
	}),
	// A function, so the title is read again when the language changes
	Tracks: () => ({
		title: i18n.t('navigation.tracks'),
	}),
}

/** The detail screens every tab stack can push, rendered inside that tab's `Stack.Navigator`. */
export function BaseStackScreens<ParamList extends BaseStackParamList>(
	TabStack: ReturnType<typeof createStackNavigator<ParamList>>,
) {
	const Stack = TabStack as unknown as ReturnType<typeof createStackNavigator<BaseStackParamList>>
	return (
		<Stack.Group>
			<Stack.Screen
				name='Artist'
				component={ArtistScreen}
				options={BaseStackOptions.Artist}
			/>
			<Stack.Screen name='Album' component={AlbumScreen} options={BaseStackOptions.Album} />
			<Stack.Screen
				name='Playlist'
				component={PlaylistScreen}
				options={BaseStackOptions.Playlist}
			/>
			<Stack.Screen
				name='InstantMix'
				component={InstantMixScreen}
				options={BaseStackOptions.InstantMix}
			/>
			<Stack.Screen name='Genre' component={GenreScreen} options={BaseStackOptions.Genre} />
			<Stack.Screen
				name='Tracks'
				component={TracksScreen}
				options={BaseStackOptions.Tracks}
			/>
		</Stack.Group>
	)
}
