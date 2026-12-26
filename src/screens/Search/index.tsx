import { createStackNavigator } from 'nitro-ui-navigation'
import type SearchParamList from './types'
import { BaseStackScreens } from '../base-stack'
import { useStackScreenOptions } from '../navigation'
import { tabStackScreenLayout } from '../screen-layout'
import { useTranslation } from 'react-i18next'
import SearchComponent from '../../components/Search'

const Stack = createStackNavigator<SearchParamList>()

export default function SearchStack() {
	const { t } = useTranslation()
	const stackScreenOptions = useStackScreenOptions()

	return (
		<Stack.Navigator
			initialRouteName='SearchScreen'
			screenOptions={stackScreenOptions}
			screenLayout={tabStackScreenLayout}>
			<Stack.Screen
				name='SearchScreen'
				component={SearchComponent}
				options={{ title: t('navigation.search') }}
			/>
			{BaseStackScreens(Stack)}
		</Stack.Navigator>
	)
}
