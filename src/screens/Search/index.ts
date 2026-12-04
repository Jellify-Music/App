import { createNativeStackNavigator } from '../static'
import placeholderScreen from '../placeholder'
import type SearchParamList from './types'
import { BaseStackScreens } from '../base-stack'
import { stackScreenOptions } from '../navigation'
import i18n from '../../i18n'

const Search = placeholderScreen('SearchScreen')

const SearchStack = createNativeStackNavigator<SearchParamList>({
	initialRouteName: 'SearchScreen',
	screenOptions: stackScreenOptions,
	screens: {
		SearchScreen: {
			screen: Search,
			options: {
				title: i18n.t('navigation.search'),
			},
		},
		...BaseStackScreens,
	},
})

export default SearchStack
