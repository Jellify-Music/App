import { useEffect } from 'react'
import { afterEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
	createNavigationContainerRef,
	createNavigatorFactory,
	StackRouter,
	useNavigationBuilder,
	type DefaultNavigatorOptions,
	type ParamListBase,
	type StackNavigationState,
	type StackRouterOptions,
} from '@react-navigation/core'
import { Platform } from 'nitro-ui-core'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import {
	createMaterialTopTabNavigator,
	MaterialTopTabBar,
	type MaterialTopTabBarProps,
} from '../../material-top-tabs'
import { JellifyDarkTheme } from '../../../components/theme'
import LibraryTabs from '../../../components/Library/component'
import { recordPresses, stopRecordingPresses, viewOfTestID } from '../../../__tests__/support/press'

const theme = JellifyDarkTheme
const RENDER_TIMEOUT = { timeout: 15000 }
const settle = () => new Promise((resolve) => setTimeout(resolve, 300))
const itOnAndroid = Platform.OS === 'android' ? it : it.skip

function setup(options: { lazy: boolean }) {
	const mounted: string[] = []
	const views: Record<string, ViewRef | null> = {}
	let bar: MaterialTopTabBarProps | undefined
	const ref = createNavigationContainerRef<ParamListBase>()

	const makeScreen = (name: string) =>
		function Screen() {
			useEffect(() => {
				mounted.push(name)
			}, [])
			return (
				<View
					ref={(node) => {
						views[name] = node
					}}
					layout={{ flex: 1 }}
				/>
			)
		}

	const Tab = createMaterialTopTabNavigator()
	const First = makeScreen('First')
	const Second = makeScreen('Second')
	const Third = makeScreen('Third')
	const Tabs = () => (
		<Tab.Navigator
			screenOptions={{ lazy: options.lazy, swipeEnabled: false }}
			tabBar={(props) => {
				bar = props
				return <View layout={{ height: 48 }} />
			}}>
			<Tab.Screen name='First' component={First} />
			<Tab.Screen name='Second' component={Second} />
			<Tab.Screen name='Third' component={Third} />
		</Tab.Navigator>
	)

	const element = (
		<NavigationContainer ref={ref} theme={theme}>
			<Tabs />
		</NavigationContainer>
	)
	return { element, Tabs, mounted, views, ref, bar: () => bar! }
}

type HostOptions = { onAndroidBackPress?: () => void }

/** A stack that renders its focused screen and reports that screen's options, as the native stack reads them. */
function createHost(onOptions: (options: HostOptions) => void) {
	function HostNavigator(
		props: DefaultNavigatorOptions<
			ParamListBase,
			undefined,
			StackNavigationState<ParamListBase>,
			HostOptions,
			Record<string, never>,
			unknown
		> &
			StackRouterOptions,
	) {
		const {
			state,
			descriptors,
			render: renderContent,
		} = useNavigationBuilder(StackRouter, props)
		const descriptor = descriptors[state.routes[state.index]!.key]!
		useEffect(() => onOptions(descriptor.options))
		return renderContent(descriptor.render())
	}
	return createNavigatorFactory(HostNavigator)()
}

function setupInStack(Tabs: () => React.ReactNode) {
	let options: HostOptions = {}
	const Host = createHost((next) => {
		options = next
	})
	const ref = createNavigationContainerRef<ParamListBase>()
	const element = (
		<QueryClientProvider client={new QueryClient()}>
			<NavigationContainer ref={ref} theme={theme}>
				<Host.Navigator>
					<Host.Screen name='Host' component={Tabs} />
				</Host.Navigator>
			</NavigationContainer>
		</QueryClientProvider>
	)
	const tabs = () => ref.getRootState()!.routes[0]!.state!
	const focusedTab = () => tabs().routes[tabs().index ?? 0]?.name
	return { element, ref, tabs, focusedTab, options: () => options }
}

const pageX = (view: ViewRef | null) => view!.parent!.getFrameInWindow().x

describe('material top tabs', () => {
	it('starts on the first route and mounts only it when lazy', async () => {
		const { element, mounted, ref } = setup({ lazy: true })
		await render(element)
		await waitFor(() => expect(mounted).toEqual(['First']))
		expect(ref.getRootState()!.index).toBe(0)
		expect(ref.getRootState()!.routeNames).toEqual(['First', 'Second', 'Third'])
	})

	it('mounts every route without lazy', async () => {
		const { element, mounted } = setup({ lazy: false })
		await render(element)
		await waitFor(
			() => expect([...mounted].sort()).toEqual(['First', 'Second', 'Third']),
			RENDER_TIMEOUT,
		)
	})

	it('mounts a lazy route when it is focused and keeps the others unmounted', async () => {
		const { element, mounted, ref } = setup({ lazy: true })
		await render(element)
		await waitFor(() => expect(mounted).toEqual(['First']))
		ref.navigate('Second')
		await waitFor(() => expect(mounted).toEqual(['First', 'Second']))
		expect(ref.getRootState()!.index).toBe(1)
	})

	it('slides the pages to the selected route when a tab is pressed', async () => {
		const { element, views, ref, bar } = setup({ lazy: false })
		await render(element)
		await waitFor(() => expect(views.Second ?? null).not.toBeNull(), RENDER_TIMEOUT)
		const width = views.First!.parent!.getFrame().width
		expect(width).toBeGreaterThan(0)
		expect(pageX(views.First)).toBeCloseTo(0, 0)
		expect(pageX(views.Second)).toBeCloseTo(width, 0)

		const second = bar().state.routes[1]!
		bar().jumpTo(second.key)
		await waitFor(() => expect(ref.getRootState()!.index).toBe(1))
		await waitFor(() => expect(pageX(views.Second)).toBeCloseTo(0, 0))
		expect(pageX(views.First)).toBeCloseTo(-width, 0)
		expect(bar().position.value).toBe(1)
	})

	it('follows a navigation action that selects another route', async () => {
		const { element, views, ref } = setup({ lazy: false })
		await render(element)
		await waitFor(() => expect(views.Third ?? null).not.toBeNull(), RENDER_TIMEOUT)
		ref.navigate('Third')
		await waitFor(() => expect(pageX(views.Third)).toBeCloseTo(0, 0))
	})

	itOnAndroid(
		'handles Android Back on its screen by going to the first route, as the tab router goes back',
		async () => {
			const { Tabs } = setup({ lazy: false })
			const { element, ref, tabs, options } = setupInStack(Tabs)
			await render(element)
			await waitFor(() => expect(ref.isReady()).toBe(true))
			await waitFor(() => expect(tabs().index).toBe(0))
			expect(options().onAndroidBackPress).toBeUndefined()

			ref.navigate('Host', { screen: 'Third' })
			await waitFor(() => expect(options().onAndroidBackPress).toBeDefined())
			options().onAndroidBackPress!()
			await waitFor(() => expect(tabs().index).toBe(0))
			await waitFor(() => expect(options().onAndroidBackPress).toBeUndefined())
		},
	)
})

describe('material top tabs: parent options', () => {
	it('sets the parent screen back handler on Android only, once for tabs other than the first', async () => {
		const { Tabs } = setup({ lazy: false })
		const { element, ref, tabs, options } = setupInStack(Tabs)
		await render(element)
		await waitFor(() => expect(ref.isReady()).toBe(true))
		await waitFor(() => expect(tabs().index).toBe(0))

		ref.navigate('Host', { screen: 'Second' })
		await waitFor(() => expect(tabs().index).toBe(1))
		await settle()
		const handler = options().onAndroidBackPress
		expect(handler !== undefined).toBe(Platform.OS === 'android')

		ref.navigate('Host', { screen: 'Third' })
		await waitFor(() => expect(tabs().index).toBe(2))
		await settle()
		expect(options().onAndroidBackPress).toBe(handler)

		ref.navigate('Host', { screen: 'Second' })
		await waitFor(() => expect(tabs().index).toBe(1))
		await settle()
		expect(options().onAndroidBackPress).toBe(handler)
	})
})

describe('Library tabs', () => {
	it('lists the tabs in upstream order and starts on Artists', async () => {
		const ref = createNavigationContainerRef<ParamListBase>()
		await render(
			<QueryClientProvider client={new QueryClient()}>
				<NavigationContainer ref={ref} theme={theme}>
					<LibraryTabs />
				</NavigationContainer>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(ref.isReady()).toBe(true))
		const state = ref.getRootState()!
		expect(state.routeNames).toEqual(['Artists', 'Albums', 'Tracks', 'Playlists'])
		expect(state.index).toBe(0)
	})

	itOnAndroid(
		'goes back from Tracks to Artists on Android Back before leaving the Library',
		async () => {
			const { element, ref, focusedTab, options } = setupInStack(LibraryTabs)
			await render(element)
			await waitFor(() => expect(ref.isReady()).toBe(true))
			ref.navigate('Host', { screen: 'Tracks' })
			await waitFor(() => expect(focusedTab()).toBe('Tracks'))
			await waitFor(() => expect(options().onAndroidBackPress).toBeDefined())
			options().onAndroidBackPress!()
			await waitFor(() => expect(focusedTab()).toBe('Artists'))
			await waitFor(() => expect(options().onAndroidBackPress).toBeUndefined())
		},
	)
})

function Page() {
	return <View layout={{ flex: 1 }} />
}

/** React Native Tab View's bar elevation (`elevation: 4`, Android only). */
const UPSTREAM_TAB_BAR_ELEVATION: Record<string, number> = { ios: 0, android: 4 }

describe('MaterialTopTabBar', () => {
	afterEach(() => stopRecordingPresses())

	it("raises the bar to upstream's elevation", async () => {
		const Tab = createMaterialTopTabNavigator()
		const Tabs = () => (
			<Tab.Navigator
				tabBar={(props) => <MaterialTopTabBar {...props} testID='material-top-tab-bar' />}>
				<Tab.Screen
					name='First'
					component={Page}
					options={{ tabBarButtonTestID: 'first-tab-button' }}
				/>
				<Tab.Screen
					name='Second'
					component={Page}
					options={{ tabBarButtonTestID: 'second-tab-button' }}
				/>
			</Tab.Navigator>
		)
		recordPresses()
		await render(
			<NavigationContainer theme={theme}>
				<Tabs />
			</NavigationContainer>,
		)
		await waitFor(() => expect(viewOfTestID('material-top-tab-bar')).toBeDefined())
		const bar = viewOfTestID('material-top-tab-bar')!
		expect(bar.translation.z).toBe(UPSTREAM_TAB_BAR_ELEVATION[Platform.OS])
	})
})
