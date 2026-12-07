import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { createBottomTabNavigator } from '../../static'
import BottomTabBar from '../../Tabs/bottom-tab-bar'
import { JellifyDarkTheme } from '../../../components/theme'
import { displayScale } from '../../../__tests__/support/row-height'
import {
	hasTestID,
	propsOfType,
	recordPresses,
	stopRecordingPresses,
	viewOfProps,
	viewOfTestID,
} from '../../../__tests__/support/press'

/** React Native's `StyleSheet.hairlineWidth`, `PixelRatio.roundToNearestPixel(0.4)`, in pixels. */
const HAIRLINE_PIXELS = Math.round(0.4 * displayScale) || 1

/** React Navigation's UIKit tab bar height, in points. */
const TAB_BAR_HEIGHT = 49

/** Upstream's tab buttons below the bar's top hairline border, in device pixels. */
const UPSTREAM_ITEM_PIXELS = {
	top: HAIRLINE_PIXELS,
	height: Math.round(TAB_BAR_HEIGHT * displayScale) - HAIRLINE_PIXELS,
}

/**
 * Upstream's hairline border, in device pixels from the bar's top edge. React Native's Android
 * border strokes 1 px centred on the edge, so half of it lies above the bar.
 */
const UPSTREAM_HAIRLINE_PIXELS =
	Platform.OS === 'android' && HAIRLINE_PIXELS === 1
		? [
				{ top: -1, height: 1, alpha: 0x80 },
				{ top: 0, height: 1, alpha: 0x80 },
			]
		: [{ top: 0, height: HAIRLINE_PIXELS, alpha: 0xff }]

/** Upstream's bar elevation (`elevation: 8` in React Navigation's styles, Android only). */
const UPSTREAM_ELEVATION: Record<string, number> = { ios: 0, android: 8 }

const BORDER_COLOR = '#888888'
const BORDER_RGB = 0x88888800

const BAR_TEST_ID = 'bottom-tab-bar'
const testIDs = ['home-tab-button', 'search-tab-button']

function Screen() {
	return <View layout={{ flex: 1 }} />
}

async function renderTabBar() {
	const Tabs = createBottomTabNavigator({
		tabBar: (props) => (
			<BottomTabBar
				{...props}
				testID={BAR_TEST_ID}
				backgroundColor='#000000'
				borderColor={BORDER_COLOR}
				activeTintColor='#ffffff'
				inactiveTintColor={BORDER_COLOR}
			/>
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
	await waitFor(() => expect([BAR_TEST_ID, ...testIDs].every(hasTestID)).toBe(true))
	await waitFor(() => expect(viewOfTestID(testIDs[0]!)!.getFrame().height).toBeGreaterThan(0))
	return viewOfTestID(BAR_TEST_ID)!
}

describe('BottomTabBar', () => {
	afterEach(async () => {
		stopRecordingPresses()
		await cleanup()
	})

	it("lays out the tab buttons below the hairline border, as upstream's bar does", async () => {
		const bar = (await renderTabBar()).getFrameInWindow()
		for (const testID of testIDs) {
			const item = viewOfTestID(testID)!.getFrameInWindow()
			expect({
				top: Math.round((item.y - bar.y) * displayScale),
				height: Math.round(item.height * displayScale),
			}).toEqual(UPSTREAM_ITEM_PIXELS)
		}
	})

	it("draws upstream's hairline border", async () => {
		const bar = (await renderTabBar()).getFrameInWindow()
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
		expect(pixels).toEqual(UPSTREAM_HAIRLINE_PIXELS)
	})

	it("raises the bar to upstream's elevation", async () => {
		const bar = await renderTabBar()
		expect(bar.translation.z).toBe(UPSTREAM_ELEVATION[Platform.OS])
	})
})
