import Miniplayer from '../../components/Miniplayer'
import InternetConnectionWatcher from '../../components/Network/internetConnectionWatcher'
import type { TabBarProps } from 'nitro-ui-navigation'
import useIsMiniPlayerActive from '../../hooks/use-mini-player'
import { useTheme } from '../../theme'
import BottomTabBar from './bottom-tab-bar'

/**
 * Draws the tab bar in the theme's colours, so a preset change applies to it immediately.
 */
export default function TabBar(props: TabBarProps) {
	const isMiniPlayerActive = useIsMiniPlayerActive()
	const theme = useTheme()

	// Key forces mini-player to remount when theme changes so colors update
	const themeKey = `${theme.background}-${theme.primary}`

	return (
		<>
			{isMiniPlayerActive && <Miniplayer key={themeKey} />}
			<InternetConnectionWatcher />

			<BottomTabBar
				{...props}
				backgroundColor={theme.background}
				borderColor={theme.borderColor}
				activeTintColor={theme.primary}
				inactiveTintColor={theme.borderColor}
			/>
		</>
	)
}
