import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import {
	createBottomTabNavigator,
	NavigationContainer,
	type TabBarProps,
} from 'nitro-ui-navigation'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'
import BottomTabBar, { usesHorizontalLabels } from '../../Tabs/bottom-tab-bar'
import { JellifyDarkTheme } from '../../../components/theme'
import { ReportedWindowSize, resizeWindow } from '../../../__tests__/support/window-resize'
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

async function renderTabBar(window?: { width: number; height: number }) {
	const Tab = createBottomTabNavigator()
	const tabBar = (props: TabBarProps) => {
		const bar = (
			<BottomTabBar
				{...props}
				testID={BAR_TEST_ID}
				backgroundColor='#000000'
				borderColor={BORDER_COLOR}
				activeTintColor='#ffffff'
				inactiveTintColor={BORDER_COLOR}
			/>
		)
		return window ? <ReportedWindowSize size={window}>{bar}</ReportedWindowSize> : bar
	}
	const Tabs = () => (
		<Tab.Navigator tabBar={tabBar}>
			<Tab.Screen
				name='HomeTab'
				component={Screen}
				options={{ title: 'Home', tabBarButtonTestID: testIDs[0] }}
			/>
			<Tab.Screen
				name='SearchTab'
				component={Screen}
				options={{ title: 'Search', tabBarButtonTestID: testIDs[1] }}
			/>
		</Tab.Navigator>
	)
	recordPresses()
	const app = (
		<NavigationContainer theme={JellifyDarkTheme}>
			<Tabs />
		</NavigationContainer>
	)
	await render(app)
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

	describe('label position', () => {
		function labelAndIcon(title: string) {
			const label = propsOfType(Text)
				.filter((props) => props.children === title)
				.map((props) => viewOfProps(props))
				.filter((view): view is NonNullable<typeof view> => view !== undefined)
				.at(-1)!
			const item = viewOfTestID(testIDs[title === 'Home' ? 0 : 1]!)!
			return { label: label.getFrameInWindow(), item: item.getFrameInWindow() }
		}

		it("puts the label beside the icon in landscape, as React Navigation's bottom tabs do", async () => {
			await renderTabBar({ width: 800, height: 400 })
			await waitFor(() => expect(labelAndIcon('Home').label.height).toBeGreaterThan(0))
			const { label, item } = labelAndIcon('Home')
			expect(label.height).toBeGreaterThan(0)
			expect(label.y + label.height).toBeLessThanOrEqual(item.y + item.height)
			const content = label.width + 5 + 12 + 31
			expect(label.x - item.x).toBeCloseTo((item.width - content) / 2 + 31 + 5, 0)
		})

		it('puts the label under the icon in portrait', async () => {
			await renderTabBar({ width: 400, height: 800 })
			await waitFor(() => expect(labelAndIcon('Home').label.height).toBeGreaterThan(0))
			const { label, item } = labelAndIcon('Home')
			expect(label.y - item.y).toBeGreaterThanOrEqual(5 + 28)
			expect(label.x + label.width / 2).toBeCloseTo(item.x + item.width / 2, 0)
		})

		it('follows a rotation through the size event', async () => {
			await renderTabBar({ width: 400, height: 800 })
			const portrait = labelAndIcon('Home').label
			resizeWindow({ width: 800, height: 400 })
			await waitFor(() => expect(labelAndIcon('Home').label.y).toBeLessThan(portrait.y))
			const landscape = labelAndIcon('Home')
			expect(landscape.label.y - landscape.item.y).toBeLessThan(5 + 28)
			resizeWindow({ width: 400, height: 800 })
			await waitFor(() => expect(labelAndIcon('Home').label.y).toBeCloseTo(portrait.y, 0))
		})

		it('keeps the label under the icon on a wide screen too narrow for five tabs of 125 points', async () => {
			expect(usesHorizontalLabels(768, 1024, 7)).toBe(false)
			expect(usesHorizontalLabels(768, 1024, 5)).toBe(true)
			expect(usesHorizontalLabels(820, 1180, 5)).toBe(true)
		})
	})
})
