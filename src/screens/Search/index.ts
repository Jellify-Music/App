import { createNativeStackNavigator } from '../static'
import type SearchParamList from './types'
import { BaseStackScreens } from '../base-stack'
import { stackScreenOptions } from '../navigation'
import i18n from '../../i18n'
import SearchComponent from '../../components/Search'

const Search = SearchComponent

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
