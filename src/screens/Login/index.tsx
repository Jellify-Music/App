import { createStackNavigator } from 'nitro-ui-navigation'
import ServerAddressScreen from './server-address'
import ServerAuthenticationScreen from './server-authentication'
import QuickConnectScreen from './quick-connect'
import type LoginStackParamList from './types'
import { stackScreenLayout } from '../screen-layout'
import { useTheme } from '../../theme'

const Stack = createStackNavigator<LoginStackParamList>()

export default function LoginStack() {
	const { background } = useTheme()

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
					title: 'Select Server',
					headerBackButtonDisplayMode: 'minimal',
				}}
			/>
			<Stack.Screen
				name='ServerAuthentication'
				component={ServerAuthenticationScreen}
				options={{
					title: 'Sign In',
					headerTitleStyle: { color: background },
					headerBackButtonDisplayMode: 'minimal',
				}}
			/>
			<Stack.Screen
				name='QuickConnect'
				component={QuickConnectScreen}
				options={{
					title: 'Quick Connect',
					headerTitleStyle: { color: background },
					headerBackButtonDisplayMode: 'minimal',
				}}
			/>
		</Stack.Navigator>
	)
}
