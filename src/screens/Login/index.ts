import { createNativeStackNavigator } from '../static'
import placeholderScreen from '../placeholder'
import ServerAddressScreen from './server-address'
import QuickConnectScreen from './quick-connect'
import type LoginStackParamList from './types'

const ServerAuthenticationScreen = placeholderScreen('ServerAuthentication')

const LoginStack = createNativeStackNavigator<LoginStackParamList>({
	initialRouteName: 'ServerAddress',
	screenOptions: {
		gestureEnabled: false,
	},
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
				headerBackButtonDisplayMode: 'minimal',
			},
		},
		QuickConnect: {
			screen: QuickConnectScreen,
		},
	},
})

export default LoginStack
