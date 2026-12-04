import { createNativeStackNavigator } from '../static'
import placeholderScreen from '../placeholder'
import type LoginStackParamList from './types'

const ServerAddressScreen = placeholderScreen('ServerAddress')
const ServerAuthenticationScreen = placeholderScreen('ServerAuthentication')
const QuickConnectScreen = placeholderScreen('QuickConnect')

const LoginStack = createNativeStackNavigator<LoginStackParamList>({
	initialRouteName: 'ServerAddress',
	screens: {
		ServerAddress: {
			screen: ServerAddressScreen,
			options: {
				headerShown: false,
			},
		},
		ServerAuthentication: {
			screen: ServerAuthenticationScreen,
			options: {
				title: '',
			},
		},
		QuickConnect: {
			screen: QuickConnectScreen,
		},
	},
})

export default LoginStack
