import { useState } from 'react'
import { CommonActions, StackActions, createNavigationContainerRef } from '@react-navigation/core'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import {
	NavigationContainer,
	createBottomTabNavigator,
	createStackNavigator,
} from 'nitro-ui-navigation'
import { Platform } from 'nitro-ui-core'
import { Text, View, useKeyboardInset, type TextInputRef } from 'nitro-ui-renderer'
import Input from '../../components/Global/utils/Input'
import RecycledList from '../../components/Global/components/Lists/recycled-list'
import { getJellifyNavTheme } from '../../components/theme'
import { ThemeProvider } from '../../theme/ThemeProvider'
import { textInputByTestID } from '../../__tests__/support/text-inputs'

let keyboard = 0

const keyboardTimeout = { timeout: 3000 }

function KeyboardProbe() {
	keyboard = useKeyboardInset()
	return null
}

const screenWith = (testID: string) =>
	function Screen() {
		return <Input testID={testID} />
	}

const SearchStack = createStackNavigator()
const Tabs = createBottomTabNavigator()
const LoginStack = createStackNavigator()
const RootStack = createStackNavigator()

const SearchScreen = screenWith('search-input')
const ArtistScreen = screenWith('artist')
const HomeScreen = screenWith('home')
const ServerAddressScreen = screenWith('server_address_input')
const ServerAuthenticationScreen = screenWith('password_input')

function SearchNavigator() {
	return (
		<SearchStack.Navigator>
			<SearchStack.Screen name='SearchScreen' component={SearchScreen} />
			<SearchStack.Screen name='Artist' component={ArtistScreen} />
		</SearchStack.Navigator>
	)
}

function TabsNavigator() {
	return (
		<Tabs.Navigator>
			<Tabs.Screen name='HomeTab' component={HomeScreen} />
			<Tabs.Screen name='SearchTab' component={SearchNavigator} />
		</Tabs.Navigator>
	)
}

function LoginNavigator() {
	return (
		<LoginStack.Navigator>
			<LoginStack.Screen name='ServerAddress' component={ServerAddressScreen} />
			<LoginStack.Screen name='ServerAuthentication' component={ServerAuthenticationScreen} />
		</LoginStack.Navigator>
	)
}

const navigationRef = createNavigationContainerRef<Record<string, object | undefined>>()

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

async function renderRoot() {
	await render(
		<ThemeProvider>
			<NavigationContainer ref={navigationRef} theme={getJellifyNavTheme('haze', 'dark')}>
				<RootStack.Navigator screenOptions={{ headerShown: false }}>
					<RootStack.Screen name='Login' component={LoginNavigator} />
					<RootStack.Screen name='Tabs' component={TabsNavigator} />
				</RootStack.Navigator>
			</NavigationContainer>
			<KeyboardProbe />
		</ThemeProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('ServerAddress'))
}

async function focus(testID: string): Promise<TextInputRef> {
	await waitFor(() => expect(textInputByTestID(testID)).toBeDefined())
	const input = textInputByTestID(testID)!
	await waitFor(() => expect(input.focus()).toBe(true))
	await waitFor(() => expect(input.isFocused).toBe(true))
	// The iOS simulator hides the software keyboard while a hardware keyboard is connected.
	if (Platform.OS === 'android')
		await waitFor(() => expect(keyboard).toBeGreaterThan(0), keyboardTimeout)
	return input
}

async function expectKeyboardClosed(input: TextInputRef) {
	await waitFor(() => expect(input.isFocused).toBe(false))
	await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)
}

async function openSearch() {
	navigationRef.dispatch(CommonActions.navigate('Tabs', { screen: 'SearchTab' }))
	await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
}

afterEach(async () => {
	await waitFor(() => expect(keyboard).toBe(0), keyboardTimeout)
})

describe('keyboard on navigation', () => {
	it('closes when the server address screen moves on to sign-in', async () => {
		await renderRoot()
		const input = await focus('server_address_input')

		navigationRef.dispatch(CommonActions.navigate('Login', { screen: 'ServerAuthentication' }))

		await waitFor(() => expect(currentRouteName()).toBe('ServerAuthentication'))
		await expectKeyboardClosed(input)
	})

	it('closes when sign-in opens the tabs', async () => {
		await renderRoot()
		navigationRef.dispatch(CommonActions.navigate('Login', { screen: 'ServerAuthentication' }))
		await waitFor(() => expect(currentRouteName()).toBe('ServerAuthentication'))
		const input = await focus('password_input')

		navigationRef.dispatch(CommonActions.navigate('Tabs'))

		await waitFor(() => expect(currentRouteName()).toBe('HomeTab'))
		await expectKeyboardClosed(input)
	})

	it('closes when a search result is opened', async () => {
		await renderRoot()
		await openSearch()
		const input = await focus('search-input')

		navigationRef.dispatch(StackActions.push('Artist'))

		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
		await expectKeyboardClosed(input)
	})

	it('closes when another tab is selected', async () => {
		await renderRoot()
		await openSearch()
		const input = await focus('search-input')

		navigationRef.dispatch(CommonActions.navigate('HomeTab'))

		await waitFor(() => expect(currentRouteName()).toBe('HomeTab'))
		await expectKeyboardClosed(input)
	})

	it('stays open while the focused screen stays', async () => {
		await renderRoot()
		await openSearch()
		const input = await focus('search-input')

		navigationRef.dispatch(CommonActions.setParams({ query: 'bowie' }))
		await new Promise((resolve) => setTimeout(resolve, 500))

		expect(input.isFocused).toBe(true)
		if (Platform.OS === 'android') expect(keyboard).toBeGreaterThan(0)
		input.blur()
	})

	it('closes when the focused input unmounts next to a list', async () => {
		const tracks = Array.from({ length: 20 }, (_, index) => ({ Id: `track-${index}` }))
		let hide = () => {}
		function Editor() {
			const [editing, setEditing] = useState(true)
			hide = () => setEditing(false)
			return editing ? <Input testID='playlist-name' /> : null
		}
		await render(
			<ThemeProvider>
				<View layout={{ flex: 1 }}>
					<Editor />
					<RecycledList
						data={tracks}
						keyExtractor={(item) => item.Id}
						renderItem={({ item }) => <Text>{item.Id}</Text>}
					/>
				</View>
				<KeyboardProbe />
			</ThemeProvider>,
		)
		const input = await focus('playlist-name')

		hide()

		await expectKeyboardClosed(input)
	})
})
