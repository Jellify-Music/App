import { createStackNavigator } from 'nitro-ui-navigation'
import ServerAddressScreen from './server-address'
import ServerAuthenticationScreen from './server-authentication'
import QuickConnectScreen from './quick-connect'
import type LoginStackParamList from './types'
import { stackScreenLayout } from '../screen-layout'

const Stack = createStackNavigator<LoginStackParamList>()

export default function LoginStack() {
	return (
		<Stack.Navigator
			initialRouteName='ServerAddress'
			screenOptions={{ gestureEnabled: false }}
			screenLayout={stackScreenLayout}>
			<Stack.Screen
				name='ServerAddress'
				component={ServerAddressScreen}
				options={{ headerShown: false, title: '' }}
			/>
			<Stack.Screen
				name='ServerAuthentication'
				component={ServerAuthenticationScreen}
				options={{ title: '', headerBackButtonDisplayMode: 'minimal' }}
			/>
			<Stack.Screen name='QuickConnect' component={QuickConnectScreen} />
		</Stack.Navigator>
	)
}
