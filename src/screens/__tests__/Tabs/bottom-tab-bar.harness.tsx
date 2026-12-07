import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { createBottomTabNavigator } from '../../static'
import BottomTabBar from '../../Tabs/bottom-tab-bar'
import { JellifyDarkTheme } from '../../../components/theme'
import { device, displayScale } from '../../../__tests__/support/row-height'
import {
	hasTestID,
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../__tests__/support/press'

/** Upstream's tab buttons below the bar's top hairline border, in device pixels. */
const UPSTREAM_ITEM_PIXELS: Record<string, { top: number; height: number }> = {
	'ios@3': { top: 1, height: 146 },
}

const testIDs = ['home-tab-button', 'search-tab-button']

function Screen() {
	return <View layout={{ flex: 1 }} />
}

async function renderTabBar() {
	let bar: ViewRef | null = null
	const Tabs = createBottomTabNavigator({
		tabBar: (props) => (
			<View
				ref={(node) => {
					bar = node
				}}>
				<BottomTabBar
					{...props}
					backgroundColor='#000000'
					borderColor='#888888'
					activeTintColor='#ffffff'
					inactiveTintColor='#888888'
				/>
			</View>
		),
		screens: {
			HomeTab: {
				screen: Screen,
				options: { title: 'Home', tabBarButtonTestID: testIDs[0] },
			},
			SearchTab: {
				screen: Screen,
				options: { title: 'Search', tabBarButtonTestID: testIDs[1] },
			},
		},
	})
	recordPresses()
	await render(
		<NavigationContainer theme={JellifyDarkTheme}>
			<Tabs />
		</NavigationContainer>,
	)
	await waitFor(() => expect(testIDs.every(hasTestID)).toBe(true))
	await waitFor(() => expect(viewOfTestID(testIDs[0]!)!.getFrame().height).toBeGreaterThan(0))
	return bar!.getFrameInWindow()
}

describe('BottomTabBar', () => {
	afterEach(async () => {
		stopRecordingPresses()
		await cleanup()
	})

	it("lays out the tab buttons below the hairline border, as upstream's bar does", async () => {
		const upstream = UPSTREAM_ITEM_PIXELS[device]
		expect(upstream).toBeDefined()
		const bar = await renderTabBar()
		for (const testID of testIDs) {
			const item = viewOfTestID(testID)!.getFrameInWindow()
			expect(Math.round((item.y - bar.y) * displayScale)).toBe(upstream!.top)
			expect(Math.round(item.height * displayScale)).toBe(upstream!.height)
		}
	})
})
