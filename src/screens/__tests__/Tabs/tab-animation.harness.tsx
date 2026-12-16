import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import {
	CommonActions,
	createNavigationContainerRef,
	type ParamListBase,
} from '@react-navigation/core'
import {
	createBottomTabNavigator,
	NavigationContainer,
	type TabAnimation,
} from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { isLiquidGlassSupported } from 'nitro-ui-glass'
import { JellifyDarkTheme } from '../../../components/theme'

const SHIFT_DISTANCE = 50

type Samples = { min: number; max: number; last: number }

function sampler(view: () => ViewRef | null) {
	const samples: Samples = { min: Infinity, max: -Infinity, last: 0 }
	const timer = setInterval(() => {
		const node = view()
		if (node === null) return
		const x = node.getFrameInWindow().x
		samples.min = Math.min(samples.min, x)
		samples.max = Math.max(samples.max, x)
		samples.last = x
	}, 4)
	return { samples, stop: () => clearInterval(timer) }
}

async function openTabs(animation: TabAnimation, { searchTab = false } = {}) {
	const views: Record<string, ViewRef | null> = { A: null, B: null }
	const Tab = createBottomTabNavigator()
	const makeScreen = (name: string) =>
		function Screen() {
			return (
				<View
					ref={(node) => {
						views[name] = node
					}}
					layout={{ flex: 1 }}
				/>
			)
		}
	const A = makeScreen('A')
	const B = makeScreen('B')
	const ref = createNavigationContainerRef<ParamListBase>()
	await render(
		<NavigationContainer ref={ref} theme={JellifyDarkTheme}>
			<Tab.Navigator screenOptions={{ animation, lazy: false }}>
				<Tab.Screen name='ATab' component={A} />
				<Tab.Screen
					name='BTab'
					component={B}
					options={{ role: searchTab ? 'search' : undefined }}
				/>
			</Tab.Navigator>
		</NavigationContainer>,
	)
	await waitFor(() => expect(views.A && views.B).toBeTruthy())
	ref.dispatch(CommonActions.navigate('BTab'))
	await new Promise((resolve) => setTimeout(resolve, 300))
	ref.dispatch(CommonActions.navigate('ATab'))
	await new Promise((resolve) => setTimeout(resolve, 300))
	const rest = views.A!.getFrameInWindow().x
	return { views, ref, rest }
}

async function switchTo(
	{ views, ref }: Awaited<ReturnType<typeof openTabs>>,
	from: 'A' | 'B',
	to: 'A' | 'B',
) {
	const outgoing = sampler(() => views[from])
	const incoming = sampler(() => views[to])
	ref.dispatch(CommonActions.navigate(`${to}Tab`))
	await new Promise((resolve) => setTimeout(resolve, 400))
	outgoing.stop()
	incoming.stop()
	return { outgoing: outgoing.samples, incoming: incoming.samples }
}

describe('tab animation', () => {
	it('shifts the outgoing screen left and the incoming one in from the right when moving to a later tab', async () => {
		const tabs = await openTabs('shift')
		const { outgoing, incoming } = await switchTo(tabs, 'A', 'B')
		expect(incoming.max - tabs.rest).toBeGreaterThan(5)
		expect(incoming.max - tabs.rest).toBeLessThanOrEqual(SHIFT_DISTANCE + 1)
		expect(outgoing.min - tabs.rest).toBeLessThan(-5)
		expect(outgoing.min - tabs.rest).toBeGreaterThanOrEqual(-SHIFT_DISTANCE - 1)
		expect(incoming.last).toBe(tabs.rest)
		expect(outgoing.max).toBeLessThanOrEqual(tabs.rest + 1)
	})

	it('shifts the outgoing screen right and the incoming one in from the left when moving to an earlier tab', async () => {
		const tabs = await openTabs('shift')
		await switchTo(tabs, 'A', 'B')
		const { outgoing, incoming } = await switchTo(tabs, 'B', 'A')
		expect(incoming.min - tabs.rest).toBeLessThan(-5)
		expect(outgoing.max - tabs.rest).toBeGreaterThan(5)
		expect(outgoing.max - tabs.rest).toBeLessThanOrEqual(SHIFT_DISTANCE + 1)
		expect(incoming.last).toBe(tabs.rest)
	})

	it('does not move the screens with fade', async () => {
		const tabs = await openTabs('fade')
		const { outgoing, incoming } = await switchTo(tabs, 'A', 'B')
		expect(incoming.min).toBe(tabs.rest)
		expect(incoming.max).toBe(tabs.rest)
		expect(outgoing.min).toBe(tabs.rest)
		expect(outgoing.max).toBe(tabs.rest)
	})

	it('does not animate without an animation', async () => {
		const tabs = await openTabs('none')
		const { outgoing, incoming } = await switchTo(tabs, 'A', 'B')
		expect(incoming.min).toBe(tabs.rest)
		expect(incoming.max).toBe(tabs.rest)
		expect(outgoing.min).toBe(tabs.rest)
		expect(outgoing.max).toBe(tabs.rest)
	})

	it('settles the incoming screen when another tab is selected during the animation', async () => {
		const tabs = await openTabs('shift')
		tabs.ref.dispatch(CommonActions.navigate('BTab'))
		await new Promise((resolve) => setTimeout(resolve, 30))
		tabs.ref.dispatch(CommonActions.navigate('ATab'))
		await waitFor(() => expect(tabs.views.A!.getFrameInWindow().x).toBe(tabs.rest))
		await new Promise((resolve) => setTimeout(resolve, 300))
		expect(tabs.views.A!.getFrameInWindow().x).toBe(tabs.rest)
	})

	// UIKit's search tab activates its search field and keyboard as it appears, which left the
	// shifted screen stuck part way: https://github.com/Jellify-Music/Re-Jellify/issues/240
	it('does not shift the search tab', async () => {
		if (!isLiquidGlassSupported) return
		const tabs = await openTabs('shift', { searchTab: true })
		const { outgoing, incoming } = await switchTo(tabs, 'A', 'B')
		expect(incoming.min).toBe(tabs.rest)
		expect(incoming.max).toBe(tabs.rest)
		expect(incoming.last).toBe(tabs.rest)
		expect(outgoing.min).toBe(tabs.rest)
		const back = await switchTo(tabs, 'B', 'A')
		expect(back.incoming.min).toBe(tabs.rest)
		expect(back.incoming.last).toBe(tabs.rest)
		expect(back.outgoing.max).toBe(tabs.rest)
	})
})
