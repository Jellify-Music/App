import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { useEffect } from 'react'
import {
	CommonActions,
	createNavigationContainerRef,
	type ParamListBase,
} from '@react-navigation/core'
import { createBottomTabNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { JellifyDarkTheme } from '../../../components/theme'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../..'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const tabs: {
	route: string
	root: string
}[] = [
	{ route: 'HomeTab', root: 'HomeScreen' },
	{
		route: 'LibraryTab',
		root: 'LibraryScreen',
	},
	{
		route: 'SearchTab',
		root: 'SearchScreen',
	},
	{
		route: 'DiscoverTab',
		root: 'Discover',
	},
	{
		route: 'SettingsTab',
		root: 'Settings',
	},
]

function currentRouteName() {
	return navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined
}

function tabState() {
	return navigationRef.getRootState()?.routes[0]?.state
}

async function openTabs() {
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
}

afterEach(() => {
	useJellifyStore.getState().setUser(undefined)
})

describe('bottom tabs', () => {
	it('renders the five tabs, starting on Home', async () => {
		await openTabs()
		expect(tabState()?.routeNames).toEqual(tabs.map((tab) => tab.route))
		expect(tabState()?.index).toBe(0)
	})

	it('opens each tab at its root screen', async () => {
		await openTabs()
		for (const tab of [...tabs].reverse()) {
			navigationRef.dispatch(CommonActions.navigate(tab.route))
			await waitFor(() => expect(currentRouteName()).toBe(tab.root))
		}
	})

	it('mounts a tab screen when it is first opened', async () => {
		const mounted: string[] = []
		const makeScreen = (name: string) =>
			function Screen() {
				useEffect(() => {
					mounted.push(name)
				}, [])
				return <View layout={{ flex: 1 }} />
			}
		const Tab = createBottomTabNavigator()
		const HomeScreen = makeScreen('Home')
		const SearchScreen = makeScreen('Search')
		const Test = () => (
			<Tab.Navigator screenOptions={{ lazy: true }}>
				<Tab.Screen name='HomeTab' component={HomeScreen} />
				<Tab.Screen name='SearchTab' component={SearchScreen} />
			</Tab.Navigator>
		)
		const ref = createNavigationContainerRef<ParamListBase>()
		await render(
			<NavigationContainer ref={ref} theme={JellifyDarkTheme}>
				<Test />
			</NavigationContainer>,
		)
		await waitFor(() => expect(mounted).toEqual(['Home']))
		ref.dispatch(CommonActions.navigate('SearchTab'))
		await waitFor(() => expect(mounted).toEqual(['Home', 'Search']))
	})
})
