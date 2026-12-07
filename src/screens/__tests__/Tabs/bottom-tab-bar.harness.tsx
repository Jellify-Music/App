import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { createBottomTabNavigator } from '../../static'
import BottomTabBar from '../../Tabs/bottom-tab-bar'
import { JellifyDarkTheme } from '../../../components/theme'
import { device, displayScale } from '../../../__tests__/support/row-height'
import {
	hasTestID,
	propsOfType,
	recordPresses,
	stopRecordingPresses,
	viewOfProps,
	viewOfTestID,
} from '../../../__tests__/support/press'

/** Upstream's tab buttons below the bar's top hairline border, in device pixels. */
const UPSTREAM_ITEM_PIXELS: Record<string, { top: number; height: number }> = {
	'ios@3': { top: 1, height: 146 },
	'android@2.625': { top: 1, height: 128 },
}

/**
 * Upstream's hairline border, in device pixels from the bar's top edge. React Native's Android
 * border strokes 1 px centred on the edge, so half of it lies above the bar.
 */
const UPSTREAM_HAIRLINE_PIXELS: Record<string, { top: number; height: number; alpha: number }[]> = {
	'ios@3': [{ top: 0, height: 1, alpha: 0xff }],
	'android@2.625': [
		{ top: -1, height: 1, alpha: 0x80 },
		{ top: 0, height: 1, alpha: 0x80 },
	],
}

/** Upstream's bar elevation (`elevation: 8` in React Navigation's styles, Android only). */
const UPSTREAM_ELEVATION: Record<string, number> = { ios: 0, android: 8 }

const BORDER_COLOR = '#888888'
const BORDER_RGB = 0x88888800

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
					borderColor={BORDER_COLOR}
					activeTintColor='#ffffff'
					inactiveTintColor={BORDER_COLOR}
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

	it("draws upstream's hairline border", async () => {
		const upstream = UPSTREAM_HAIRLINE_PIXELS[device]
		expect(upstream).toBeDefined()
		const bar = await renderTabBar()
		const hairlines = new Set(
			propsOfType(View)
				.map((props) => viewOfProps(props))
				.filter((view): view is ViewRef => {
					const color = view?.backgroundColor
					return color !== undefined && color - (color % 256) === BORDER_RGB
				}),
		)
		const pixels = [...hairlines]
			.map((view) => {
				const frame = view.getFrameInWindow()
				return {
					top: Math.round((frame.y - bar.y) * displayScale),
					height: Math.round(frame.height * displayScale),
					alpha: view.backgroundColor! % 256,
				}
			})
			.sort((a, b) => a.top - b.top)
		expect(pixels).toEqual(upstream!)
	})

	it("raises the bar to upstream's elevation", async () => {
		await renderTabBar()
		const root = viewOfTestID(testIDs[0]!)!.parent!.parent!
		expect(root.translation.z).toBe(UPSTREAM_ELEVATION[Platform.OS])
	})
})
