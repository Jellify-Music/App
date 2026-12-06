import { createNativeStackNavigator } from '../static'
import ServerAddressScreen from './server-address'
import ServerAuthenticationScreen from './server-authentication'
import QuickConnectScreen from './quick-connect'
import type LoginStackParamList from './types'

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
				title: '',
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
