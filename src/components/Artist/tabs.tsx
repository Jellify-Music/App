import { useEffect } from 'react'
import { useTheme } from '@react-navigation/core'
import RecycledList from '../Global/components/Lists/recycled-list'
import { useAnimatedValue } from '../Global/utils/Animated'
import { appTabBarOptions, pageAnimation, TopTabBar } from '../../screens/material-top-tabs'

export type ArtistTab = 'home' | 'discography' | 'tracks' | 'playlists' | 'mix' | 'info'

interface ArtistTabsProps {
	tabs: { key: ArtistTab; title: string }[]
	selected: ArtistTab
	onSelect: (tab: ArtistTab) => void
}

/** Wide enough for the longest label; six of these overflow a phone, so the bar scrolls. */
const TAB_WIDTH = 116

export const ARTIST_TABS_HEIGHT = 48

/** The Library's tab bar, scrolling sideways. */
export default function ArtistTabs({ tabs, selected, onSelect }: ArtistTabsProps) {
	const { colors } = useTheme()
	const index = tabs.findIndex((tab) => tab.key === selected)
	const position = useAnimatedValue(index)

	// Follows the selection rather than presses, because section arrows change tabs too
	useEffect(() => {
		position.timing(index, pageAnimation(index - position.value))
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
			horizontal
			// The whole bar is one item, which changes with the selection so that it redraws
			data={[{ index, routes }]}
			keyExtractor={() => 'tabs'}
			estimatedItemSize={TAB_WIDTH * tabs.length}
			showsHorizontalScrollIndicator={false}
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
