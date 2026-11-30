import React from 'react'
import { PlayerProvider, usePlayerContext } from '../../providers/Player'
import usePlayerStore from '../../stores/player'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { YStack, ZStack, Sheet } from 'tamagui'
import Scrubber from './components/scrubber'
import Controls from './components/controls'
import Footer from './components/footer'
import BlurredBackground, { BlurOverlay } from './components/blurred-background'
import PlayerContent from './components/content'
import SongInfo from './components/song-info'
import { usePerformanceMonitor } from '../../hooks/use-performance-monitor'
import { useCurrentTrack } from '../../stores/player/queue'
import Queue from '../Queue'
import { Platform } from 'react-native'
import PlayerHeading from './components/heading'

export default function PlayerScreen(): React.JSX.Element {
	const { isPlayerOpen } = usePlayerStore()

	return (
		<Sheet
			open={isPlayerOpen}
			snapPoints={[90]}
			modal
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={() => usePlayerStore.setState({ isPlayerOpen: false })}
			transition='medium'
		>
			<Sheet.Overlay transition='quick' opacity='0.5 enter:0 exit:0' />
			<Sheet.Background>
				<BlurredBackground />
			</Sheet.Background>
			<Sheet.Container>
				<PlayerProvider>
					<Player />

					<Queue />
				</PlayerProvider>
			</Sheet.Container>
		</Sheet>
	)
}

export function Player(): React.JSX.Element {
	usePerformanceMonitor('PlayerScreen', 5)

	const nowPlaying = useCurrentTrack()

	const { top, bottom } = useSafeAreaInsets()

	const { pageHeight } = usePlayerContext()

	/**
	 * The padding to apply at the top of the player content, accounting for the safe area on Android devices.
	 *
	 * iOS doesn't need this due to being displayed in a modal underneath the safe area.
	 */
	const paddingTop = Platform.OS === 'android' ? top : undefined

	return nowPlaying ? (
		<ZStack collapsable={false} width='100%' height={pageHeight}>
			<BlurOverlay />

			<YStack
				flex={1}
				justifyContent='center'
				paddingTop={paddingTop}
				marginTop='3'
				marginBottom={bottom}
			>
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
