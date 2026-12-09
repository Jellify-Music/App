import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { useEffect } from 'react'
import {
	CommonActions,
	StackActions,
	createNavigationContainerRef,
	type NavigationProp,
	type ParamListBase,
} from '@react-navigation/core'
import { createBottomTabNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import TabBar from '../../Tabs/tab-bar'
import { JellifyDarkTheme } from '../../../components/theme'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Root from '../..'
import navigationRef from '../../navigation'
import useJellifyStore from '../../../stores/auth'
import i18n from '../../../i18n'
import {
	hasText,
	hasTestID,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const user = { id: 'user', name: 'demo', accessToken: 'token' }

const tabs: {
	route: string
	testID: string
	label:
		| 'navigation.home'
		| 'navigation.library'
		| 'navigation.search'
		| 'navigation.discover'
		| 'navigation.settings'
	root: string
}[] = [
	{ route: 'HomeTab', testID: 'home-tab-button', label: 'navigation.home', root: 'HomeScreen' },
	{
		route: 'LibraryTab',
		testID: 'library-tab-button',
		label: 'navigation.library',
		root: 'Artists',
	},
	{
		route: 'SearchTab',
		testID: 'search-tab-button',
		label: 'navigation.search',
		root: 'SearchScreen',
	},
	{
		route: 'DiscoverTab',
		testID: 'discover-tab-button',
		label: 'navigation.discover',
		root: 'Discover',
	},
	{
		route: 'SettingsTab',
		testID: 'settings-tab-button',
		label: 'navigation.settings',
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
	recordPresses()
	useJellifyStore.getState().setUser(user)
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<Root />
		</QueryClientProvider>,
	)
	await waitFor(() => expect(currentRouteName()).toBe('HomeScreen'))
}

afterEach(() => {
	stopRecordingPresses()
	useJellifyStore.getState().setUser(undefined)
})

describe('bottom tab bar', () => {
	it('renders the five tabs with their testIDs and labels', async () => {
		await openTabs()
		for (const tab of tabs) {
			await waitFor(() => expect(hasTestID(tab.testID)).toBe(true))
			expect(hasText(i18n.t(tab.label))).toBe(true)
		}
		expect(tabState()?.routeNames).toEqual(tabs.map((tab) => tab.route))
		expect(tabState()?.index).toBe(0)
	})

	it('switches to each tab when its button is pressed', async () => {
		await openTabs()
		for (const tab of [...tabs].reverse()) {
			await waitFor(() => expect(hasTestID(tab.testID)).toBe(true))
			pressTestID(tab.testID)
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
			<Tab.Navigator screenOptions={{ lazy: true }} tabBar={(props) => <TabBar {...props} />}>
				<Tab.Screen
					name='HomeTab'
					component={HomeScreen}
					options={{ tabBarButtonTestID: 'home-tab-button' }}
				/>
				<Tab.Screen
					name='SearchTab'
					component={SearchScreen}
					options={{ tabBarButtonTestID: 'search-tab-button' }}
				/>
			</Tab.Navigator>
		)
		const ref = createNavigationContainerRef<ParamListBase>()
		recordPresses()
		await render(
			<NavigationContainer ref={ref} theme={JellifyDarkTheme}>
				<Test />
			</NavigationContainer>,
		)
		await waitFor(() => expect(mounted).toEqual(['Home']))
		pressTestID('search-tab-button')
		await waitFor(() => expect(mounted).toEqual(['Home', 'Search']))
	})

	it('pops a tab stack to its root when its button is pressed again', async () => {
		await openTabs()
		navigationRef.dispatch(CommonActions.navigate('SearchTab'))
		await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
		navigationRef.dispatch(StackActions.push('Artist', { artist: { Name: 'Artist' } }))
		await waitFor(() => expect(currentRouteName()).toBe('Artist'))
		pressTestID('search-tab-button')
		await waitFor(() => expect(currentRouteName()).toBe('SearchScreen'))
	})

	it('emits tabPress to the tab navigator on every press and honours preventDefault', async () => {
		const presses: { focused: boolean }[] = []
		let prevent = false
		function Probe({ navigation }: { navigation: NavigationProp<ParamListBase> }) {
			useEffect(
				() =>
					navigation.addListener(
						'tabPress' as never,
						((event: { defaultPrevented: boolean; preventDefault: () => void }) => {
							presses.push({ focused: navigation.isFocused() })
							if (prevent) event.preventDefault()
						}) as never,
					),
				[navigation],
			)
			return <View layout={{ flex: 1 }} />
		}
		const Tab = createBottomTabNavigator()
		const Test = () => (
			<Tab.Navigator
				screenOptions={{ lazy: false }}
				tabBar={(props) => <TabBar {...props} />}>
				<Tab.Screen
					name='HomeTab'
					component={Probe}
					options={{ title: 'Home', tabBarButtonTestID: 'home-tab-button' }}
				/>
				<Tab.Screen
					name='SearchTab'
					component={Probe}
					options={{ title: 'Search', tabBarButtonTestID: 'search-tab-button' }}
				/>
			</Tab.Navigator>
		)
		const ref = createNavigationContainerRef<ParamListBase>()
		recordPresses()
		await render(
			<NavigationContainer ref={ref} theme={JellifyDarkTheme}>
				<Test />
			</NavigationContainer>,
		)
		await waitFor(() => expect(hasTestID('search-tab-button')).toBe(true))
		pressTestID('home-tab-button')
		await waitFor(() => expect(presses.length).toBeGreaterThan(0))
		expect(ref.getCurrentRoute()?.name).toBe('HomeTab')
		const count = presses.length
		prevent = true
		pressTestID('search-tab-button')
		await waitFor(() => expect(presses.length).toBeGreaterThan(count))
		expect(ref.getCurrentRoute()?.name).toBe('HomeTab')
		prevent = false
		pressTestID('search-tab-button')
		await waitFor(() => expect(ref.getCurrentRoute()?.name).toBe('SearchTab'))
	})
})
