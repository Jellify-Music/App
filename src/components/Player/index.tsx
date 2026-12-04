import React from 'react'
import { PlayerProvider, usePlayerContext } from '../../providers/Player'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { YStack, ZStack } from 'tamagui'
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

	const { bottom, top } = useSafeAreaInsets()

	const { pageHeight } = usePlayerContext()

	return nowPlaying ? (
		<ZStack justifyContent='center' paddingTop={top} paddingBottom={bottom} height={pageHeight}>
			<BlurredBackground pageHeight={pageHeight} />

			<YStack flex={1}>
				<PlayerHeading />

				{/* flexGrow 1 */}
				<PlayerContent />

				<YStack flexShrink={1} gap='4' justifyContent='flex-start' margin='4'>
					<SongInfo />
					<Scrubber />
					<Controls />
					<Footer />
				</YStack>
			</YStack>
		</ZStack>
	) : (
		<></>
	)
}
