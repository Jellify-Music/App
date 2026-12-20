import React from 'react'
import { View } from 'nitro-ui-renderer'
import { PlayerProvider, usePlayerContext } from '../../providers/Player'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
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
import { PLAYER_HORIZONTAL_INSET } from '../../configs/styling/dimensions'

/** Keeps the heading clear of the sheet's rounded top edge. */
const SHEET_TOP_INSET = 18

const controlsInset = {
	marginTop: 18,
	paddingHorizontal: PLAYER_HORIZONTAL_INSET,
	paddingBottom: 18,
}

export default function PlayerScreen({
	onPageChange,
}: {
	/** Called with the page the player settles on: 0 for the player, 1 for the queue. */
	onPageChange?: (page: number) => void
}): React.JSX.Element {
	return (
		<PlayerProvider onPageChange={onPageChange}>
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
		<View
			layout={{
				justifyContent: 'center',
				paddingTop: top + SHEET_TOP_INSET,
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
						gap: 18,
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
