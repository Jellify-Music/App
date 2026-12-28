import { createStackNavigator } from 'nitro-ui-navigation'
import type LibraryStackParamList from './types'
import { bottomSheetOptions, modalOptions } from '../../utils/navigating/form-sheet'
import AddPlaylist from './add-playlist'
import GeneratePlaylistScreen from './generate-playlist'
import { BaseStackScreens } from '../base-stack'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import SortOptionsSheet from '../SortOptions'
import LibraryHome from '../../components/Library/home'
import {
	AlbumsScreen,
	ArtistsScreen,
	GenresScreen,
	LibraryTracksScreen,
	PlaylistsScreen,
	RadiosScreen,
} from './sections'
import FiltersSheet from '../Filters'
import YearSelectionScreen from '../YearSelection'
import GenreSelectionScreen from '../GenreSelection'
import { useTranslation } from 'react-i18next'

const Stack = createStackNavigator<LibraryStackParamList>()

export default function LibraryStack() {
	const { t } = useTranslation()
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='LibraryScreen'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='LibraryScreen'
				component={LibraryHome}
				options={{ title: t('navigation.library') }}
			/>
			<Stack.Screen
				name='Artists'
				component={ArtistsScreen}
				options={{ title: t('library.tabs.artists') }}
			/>
			<Stack.Screen
				name='Albums'
				component={AlbumsScreen}
				options={{ title: t('library.tabs.albums') }}
			/>
			<Stack.Screen
				name='LibraryTracks'
				component={LibraryTracksScreen}
				options={{ title: t('library.tabs.tracks') }}
			/>
			<Stack.Screen
				name='Playlists'
				component={PlaylistsScreen}
				options={{ title: t('library.tabs.playlists') }}
			/>
			<Stack.Screen
				name='Genres'
				component={GenresScreen}
				options={{ title: t('library.tabs.genres') }}
			/>
			<Stack.Screen
				name='Radios'
				component={RadiosScreen}
				options={{ title: t('library.tabs.radios') }}
			/>
			{BaseStackScreens(Stack)}
			<Stack.Screen
				name='AddPlaylist'
				component={AddPlaylist}
				options={{ title: t('library.createPlaylist'), ...bottomSheetOptions }}
			/>
			<Stack.Screen
				name='Filters'
				component={FiltersSheet}
				options={{ title: t('navigation.filters'), ...bottomSheetOptions }}
			/>
			<Stack.Screen
				name='SortOptions'
				component={SortOptionsSheet}
				options={{ title: t('library.sort'), ...bottomSheetOptions }}
			/>
			<Stack.Screen
				name='GenreSelection'
				component={GenreSelectionScreen}
				options={{ title: t('genres.title'), ...modalOptions }}
			/>
			<Stack.Screen
				name='YearSelection'
				component={YearSelectionScreen}
				options={{ title: t('filters.yearRange'), ...modalOptions }}
			/>
			<Stack.Screen
				name='GeneratePlaylist'
				component={GeneratePlaylistScreen}
				options={{ title: t('library.generatePlaylist'), ...bottomSheetOptions }}
			/>
		</Stack.Navigator>
	)
}
