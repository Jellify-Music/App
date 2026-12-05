import { createNativeStackNavigator } from '../static'
import type LibraryStackParamList from './types'
import { bottomSheetOptions, modalOptions } from '../../utils/navigating/form-sheet'
import placeholderScreen from '../placeholder'
import { BaseStackScreens } from '../base-stack'
import { stackScreenOptions } from '../navigation'
import LibraryTabs from '../../components/Library/component'
import i18n from '../../i18n'

const AddPlaylist = placeholderScreen('AddPlaylist')
const FiltersSheet = placeholderScreen('Filters')
const SortOptionsSheet = placeholderScreen('SortOptions')
const YearSelectionScreen = placeholderScreen('YearSelection')
const GenreSelectionScreen = placeholderScreen('GenreSelection')
const DeletePlaylist = placeholderScreen('DeletePlaylist')
const GeneratePlaylistScreen = placeholderScreen('GeneratePlaylist')

const LibraryStack = createNativeStackNavigator<LibraryStackParamList>({
	initialRouteName: 'LibraryScreen',
	screenOptions: stackScreenOptions,
	screens: {
		LibraryScreen: {
			screen: LibraryTabs,
			options: {
				title: i18n.t('navigation.library'),

				// I honestly don't think we need a header for this screen, given that there are
				// tabs on the top of the screen for navigating the library, but if we want one,
				// we can use the title above
				headerShown: false,
			},
		},
		...BaseStackScreens,
		AddPlaylist: {
			screen: AddPlaylist,
			options: {
				title: i18n.t('library.createPlaylist'),
				...bottomSheetOptions,
			},
		},
		Filters: {
			screen: FiltersSheet,
			options: {
				title: i18n.t('navigation.filters'),
				...bottomSheetOptions,
			},
		},
		SortOptions: {
			screen: SortOptionsSheet,
			options: {
				title: i18n.t('library.sort'),
				...bottomSheetOptions,
			},
		},
		GenreSelection: {
			screen: GenreSelectionScreen,
			options: {
				title: i18n.t('genres.title'),
				...modalOptions,
			},
		},
		YearSelection: {
			screen: YearSelectionScreen,
			options: {
				title: i18n.t('filters.yearRange'),
				...modalOptions,
			},
		},
		DeletePlaylist: {
			screen: DeletePlaylist,
			options: {
				title: i18n.t('context.deletePlaylist'),
				...bottomSheetOptions,
				headerShown: false,
			},
		},
		GeneratePlaylist: {
			screen: GeneratePlaylistScreen,
			options: {
				title: i18n.t('library.generatePlaylist'),
				...bottomSheetOptions,
			},
		},
	},
})

export default LibraryStack
