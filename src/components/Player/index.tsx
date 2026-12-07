import React from 'react'
import { View } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { PlayerProvider, usePlayerContext } from '../../providers/Player'
import { useWindowSafeAreaInsets } from '../../providers/WindowSafeArea'
import { spaceTokens } from '../../theme/tokens'
import Scrubber from './components/scrubber'
import Controls from './components/controls'
import Footer from './components/footer'
import PlayerContent from './components/content'
import SongInfo from './components/song-info'
import { usePerformanceMonitor } from '../../hooks/use-performance-monitor'
import { useCurrentTrack } from '../../stores/player/queue'
import Queue from '../Queue'
import PlayerHeading from './components/heading'
import BlurredBackground from './components/blurred-background'

const controlsInset =
	Platform.OS === 'android'
		? { marginVertical: spaceTokens['4'], paddingHorizontal: spaceTokens['4'] }
		: { margin: spaceTokens['4'] }

export default function PlayerScreen(): React.JSX.Element {
	return (
		<PlayerProvider>
			<Player />

			<Queue />
		</PlayerProvider>
	)
}

export function Player(): React.JSX.Element {
	usePerformanceMonitor('PlayerScreen', 5)

	const nowPlaying = useCurrentTrack()

	const { bottom, top } = useWindowSafeAreaInsets()

	const { pageHeight } = usePlayerContext()

	return nowPlaying ? (
		<View
			layout={{
				justifyContent: 'center',
				paddingTop: top,
				paddingBottom: bottom,
				height: pageHeight,
			}}>
			<BlurredBackground pageHeight={pageHeight} />

			<View layout={{ flex: 1 }}>
				<PlayerHeading />

				{/* flexGrow 1 */}
				<PlayerContent />

				<View
					layout={{
						flexShrink: 1,
						gap: spaceTokens['4'],
						justifyContent: 'flex-start',
						...controlsInset,
					}}>
					<SongInfo />
					<Scrubber />
					<Controls />
					<Footer />
				</View>
			</View>
		</View>
	) : (
		<></>
	)
}
