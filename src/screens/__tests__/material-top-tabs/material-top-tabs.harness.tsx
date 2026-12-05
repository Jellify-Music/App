import { useEffect } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createNavigationContainerRef, type ParamListBase } from '@react-navigation/core'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { createMaterialTopTabNavigator } from '../../static'
import type { MaterialTopTabBarProps } from '../../material-top-tabs'
import { JellifyDarkTheme } from '../../../components/theme'
import LibraryTabs from '../../../components/Library/component'

const theme = JellifyDarkTheme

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

	const Tabs = createMaterialTopTabNavigator({
		screenOptions: { lazy: options.lazy, swipeEnabled: false },
		tabBar: (props) => {
			bar = props
			return <View layout={{ height: 48 }} />
		},
		screens: {
			First: { screen: makeScreen('First') },
			Second: { screen: makeScreen('Second') },
			Third: { screen: makeScreen('Third') },
		},
	})

	const element = (
		<NavigationContainer ref={ref} theme={theme}>
			<Tabs />
		</NavigationContainer>
	)
	return { element, mounted, views, ref, bar: () => bar! }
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
		await waitFor(() => expect([...mounted].sort()).toEqual(['First', 'Second', 'Third']))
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
		await waitFor(() => expect(views.Second ?? null).not.toBeNull())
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
		await waitFor(() => expect(views.Third ?? null).not.toBeNull())
		ref.navigate('Third')
		await waitFor(() => expect(pageX(views.Third)).toBeCloseTo(0, 0))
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
})
