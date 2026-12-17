import { createStackNavigator } from 'nitro-ui-navigation'
import type LibraryStackParamList from './types'
import { bottomSheetOptions, modalOptions } from '../../utils/navigating/form-sheet'
import AddPlaylist from './add-playlist'
import DeletePlaylist from './delete-playlist'
import GeneratePlaylistScreen from './generate-playlist'
import { BaseStackScreens } from '../base-stack'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import SortOptionsSheet from '../SortOptions'
import LibraryTabs from '../../components/Library/component'
import FiltersSheet from '../Filters'
import YearSelectionScreen from '../YearSelection'
import GenreSelectionScreen from '../GenreSelection'
import i18n from '../../i18n'

const Stack = createStackNavigator<LibraryStackParamList>()

export default function LibraryStack() {
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='LibraryScreen'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='LibraryScreen'
				component={LibraryTabs}
				options={{
					title: i18n.t('navigation.library'),

					// I honestly don't think we need a header for this screen, given that there are
					// tabs on the top of the screen for navigating the library, but if we want one,
					// we can use the title above
					headerShown: false,
				}}
			/>
			{BaseStackScreens(Stack)}
			<Stack.Screen
				name='AddPlaylist'
				component={AddPlaylist}
				options={{ title: i18n.t('library.createPlaylist'), ...bottomSheetOptions }}
			/>
			<Stack.Screen
				name='Filters'
				component={FiltersSheet}
				options={{ title: i18n.t('navigation.filters'), ...bottomSheetOptions }}
			/>
			<Stack.Screen
				name='SortOptions'
				component={SortOptionsSheet}
				options={{ title: i18n.t('library.sort'), ...bottomSheetOptions }}
			/>
			<Stack.Screen
				name='GenreSelection'
				component={GenreSelectionScreen}
				options={{ title: i18n.t('genres.title'), ...modalOptions }}
			/>
			<Stack.Screen
				name='YearSelection'
				component={YearSelectionScreen}
				options={{ title: i18n.t('filters.yearRange'), ...modalOptions }}
			/>
			<Stack.Screen
				name='DeletePlaylist'
				component={DeletePlaylist}
				options={{
					title: i18n.t('context.deletePlaylist'),
					...bottomSheetOptions,
					headerShown: false,
				}}
			/>
			<Stack.Screen
				name='GeneratePlaylist'
				component={GeneratePlaylistScreen}
				options={{ title: i18n.t('library.generatePlaylist'), ...bottomSheetOptions }}
			/>
		</Stack.Navigator>
	)
}
