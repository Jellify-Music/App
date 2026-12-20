import { createStackNavigator } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import ServerAddressScreen from './server-address'
import ServerAuthenticationScreen from './server-authentication'
import QuickConnectScreen from './quick-connect'
import type LoginStackParamList from './types'
import { stackScreenLayout } from '../screen-layout'
import { useTheme } from '../../theme'

const Stack = createStackNavigator<LoginStackParamList>()

export default function LoginStack() {
	const { background } = useTheme()
	const { t } = useTranslation()

	return (
		<Stack.Navigator
			initialRouteName='ServerAddress'
			screenOptions={{ gestureEnabled: false }}
			screenLayout={stackScreenLayout}>
			<Stack.Screen
				name='ServerAddress'
				component={ServerAddressScreen}
				options={{
					headerShown: false,
					title: t('login.selectServer'),
					headerBackButtonDisplayMode: 'minimal',
				}}
			/>
			<Stack.Screen
				name='ServerAuthentication'
				component={ServerAuthenticationScreen}
				options={{
					title: t('login.signIn'),
					headerTitleStyle: { color: background },
					headerBackButtonDisplayMode: 'minimal',
				}}
			/>
			<Stack.Screen
				name='QuickConnect'
				component={QuickConnectScreen}
				options={{
					title: t('login.quickConnect'),
					headerTitleStyle: { color: background },
					headerBackButtonDisplayMode: 'minimal',
				}}
			/>
		</Stack.Navigator>
	)
}
