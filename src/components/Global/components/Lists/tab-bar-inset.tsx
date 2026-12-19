import { use, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { BottomTabBarHeightContext } from 'nitro-ui-navigation'

/**
 * A spacer the height of the tab bar, so the last row of a list in a tab scrolls up clear of it on iOS.
 *
 * The inset shrinks while the iOS 26 tab bar is minimized. Shrinking the list end with it pulls a list
 * scrolled to the end back up, which expands the bar again and repeats every frame, so it keeps its tallest height.
 */
export function useTabBarInset(horizontal: boolean | undefined) {
	const tabBarContextHeight = use(BottomTabBarHeightContext) ?? 0
	const [tallestTabBarHeight, setTallestTabBarHeight] = useState(tabBarContextHeight)
	if (tabBarContextHeight > tallestTabBarHeight) setTallestTabBarHeight(tabBarContextHeight)
	const tabBarHeight = horizontal ? 0 : Math.max(tabBarContextHeight, tallestTabBarHeight)
	return tabBarHeight > 0 ? <View layout={{ height: tabBarHeight }} /> : null
}
