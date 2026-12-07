import { View } from 'nitro-ui-renderer'
import { useIsRestoring } from '@tanstack/react-query'
import { usePreventRemove } from '@react-navigation/core'
import RecentArtists from './components/recent-artists'
import RecentlyPlayed from './components/recently-played'
import FrequentArtists from './components/frequent-artists'
import FrequentlyPlayedTracks from './components/frequent-tracks'
import RecentPlaylists from './components/recent-playlists'
import useHomeQueries from '../../api/mutations/home'
import { usePerformanceMonitor } from '../../hooks/use-performance-monitor'
import { useRecentlyPlayedTracks } from '../../api/queries/recents'
import RecycledList from '../Global/components/Lists/recycled-list'
import { useTheme } from '../../theme'
import { getTokenValue } from '../../theme/helpers'
import { spaceTokens } from '../../theme/tokens'

const COMPONENT_NAME = 'Home'

const CONTENT = ['home-content']

export function Home(): React.JSX.Element {
	const theme = useTheme()

	usePreventRemove(true, () => {})

	usePerformanceMonitor(COMPONENT_NAME, 5)

	const { isPending: refreshing, mutateAsync: refresh } = useHomeQueries()

	const { isPending: loadingInitialData } = useRecentlyPlayedTracks()

	const isRestoring = useIsRestoring()

	const onRefresh = async () => {
		await refresh()
	}

	return (
		<RecycledList<string>
			data={CONTENT}
			keyExtractor={(key) => key}
			renderItem={() => <HomeContent />}
			contentPadding={{ top: getTokenValue('2'), bottom: getTokenValue('2') }}
			showsVerticalScrollIndicator
			refreshControl={{
				refreshing: refreshing || loadingInitialData || isRestoring,
				onRefresh,
				tintColor: theme.primary,
			}}
		/>
	)
}

function HomeContent(): React.JSX.Element {
	return (
		<View layout={{ gap: spaceTokens['2'] }}>
			<RecentArtists />

			<RecentlyPlayed />

			<RecentPlaylists />

			<FrequentArtists />

			<FrequentlyPlayedTracks />
		</View>
	)
}
