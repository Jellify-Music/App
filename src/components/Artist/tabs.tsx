import { useEffect, useRef } from 'react'
import { useTheme } from '@react-navigation/core'
import RecycledList, { type RecycledListRef } from '../Global/components/Lists/recycled-list'
import { tabOffset } from './utils'
import { useFrameSize } from '../../hooks/use-frame-size'
import { useAnimatedValue } from 'app-animations'
import { appTabBarOptions, pageAnimation, TopTabBar } from '../../screens/material-top-tabs'

export type ArtistTab = 'home' | 'discography' | 'tracks' | 'playlists' | 'info'

interface ArtistTabsProps {
	tabs: { key: ArtistTab; title: string }[]
	selected: ArtistTab
	onSelect: (tab: ArtistTab) => void
}

/** Wide enough for the longest label; five of these overflow a phone, so the bar scrolls. */
const TAB_WIDTH = 116

export const ARTIST_TABS_HEIGHT = 48

/** The Library's tab bar, scrolling sideways. */
export default function ArtistTabs({ tabs, selected, onSelect }: ArtistTabsProps) {
	const { colors } = useTheme()
	const index = tabs.findIndex((tab) => tab.key === selected)
	const position = useAnimatedValue(index)

	const list = useRef<RecycledListRef>(null)
	const { width } = useFrameSize()
	const offset = useRef(0)
	const laidOut = useRef(false)

	// Section arrows change tabs too, and the tab they pick may be past the edge of the screen
	useEffect(() => {
		const target = tabOffset(index, offset.current, width, tabs.length, TAB_WIDTH)
		const scroll = () => {
			laidOut.current = true
			if (target === offset.current) return
			offset.current = target
			list.current?.scrollToOffset({ offset: target, animated: true })
		}
		if (laidOut.current) return scroll()
		// The list can't scroll until it has been laid out
		const timer = setTimeout(scroll, 100)
		return () => clearTimeout(timer)
	}, [index, width, tabs.length])

	// Follows the selection rather than presses, because section arrows change tabs too
	useEffect(() => {
		position.animateTo(index, pageAnimation(index - position.value))
	}, [index, position])

	const routes = tabs.map(({ key, title }) => ({
		key,
		name: title,
		options: {
			...appTabBarOptions(colors),
			tabBarButtonTestID: `artist-${key}-tab-button`,
		},
	}))

	return (
		<RecycledList
			ref={list}
			horizontal
			// The whole bar is one item, which changes with the selection so that it redraws
			data={[{ index, routes }]}
			keyExtractor={() => 'tabs'}
			estimatedItemSize={TAB_WIDTH * tabs.length}
			showsHorizontalScrollIndicator={false}
			onScroll={(event) => {
				offset.current = event.offset
			}}
			renderItem={({ item }) => (
				<TopTabBar
					routes={item.routes}
					index={item.index}
					position={position}
					tabWidth={TAB_WIDTH}
					onPress={(route) => onSelect(tabs.find((tab) => tab.key === route.key)!.key)}
				/>
			)}
			layout={{ height: ARTIST_TABS_HEIGHT, flex: 0 }}
		/>
	)
}
