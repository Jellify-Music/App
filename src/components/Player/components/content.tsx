import React, { useRef } from 'react'
import { Animated } from 'app-animations'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import usePlayerStore from '../../../stores/player'
import { useCurrentTrack } from '../../../stores/player/queue'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { useAlbumCoverGesture } from '../../../hooks/gestures/player'
import { supportedShadow } from '../../../utils/shadows'
import { useTheme } from '../../../theme/ThemeProvider'
import Lyrics from '../../Lyrics/lyrics'
import ItemImage from '../../Global/components/image'
import useSettledHeight from '../../../hooks/use-settled-height'
import { usePlayerContext } from '../../../providers/Player'
import { PLAYER_HORIZONTAL_INSET } from '../../../configs/styling/dimensions'

const HIDDEN = { opacity: 0, scale: 0.8 }
const SHOWN = { opacity: 1, scale: 1 }
const EXPAND = { duration: 0.3, curve: AnimationCurve.EaseOut }

export default function PlayerContent(): React.JSX.Element {
	const displayLyrics = usePlayerStore((state) => state.displayLyrics)

	return (
		<View layout={{ flex: 1, justifyContent: 'flex-start' }}>
			{displayLyrics ? (
				<>
					<View layout={{ flex: 16.5 }} />
					<View layout={{ flex: 67 }}>
						<Lyrics />
					</View>
					<View layout={{ flex: 16.5 }} />
				</>
			) : (
				<View
					layout={{
						flex: 1,
						maxHeight: '67%',
						marginTop: 'auto',
						marginBottom: 'auto',
					}}>
					<PlayerArtwork />
				</View>
			)}
		</View>
	)
}

function PlayerArtwork(): React.JSX.Element {
	const nowPlaying = useCurrentTrack()

	const { pageHeight } = usePlayerContext()

	const albumCoverGesture = useAlbumCoverGesture()

	const { shadowColor } = useTheme()

	const item = getTrackDto(nowPlaying)

	// The layout sizes the artwork, so a late measurement can't leave it covering the controls.
	// The measured height only sets its corner radius and shadow.
	const container = useRef<ViewRef>(null)
	const { height, settled } = useSettledHeight(container, pageHeight)

	return (
		<View
			ref={container}
			layout={{
				flex: 1,
				alignItems: 'center',
				justifyContent: 'center',
				paddingHorizontal: 7,
				marginHorizontal: PLAYER_HORIZONTAL_INSET,
			}}>
			<View
				layout={{
					position: 'absolute',
					top: 0,
					left: 0,
					right: 0,
					bottom: 0,
					alignItems: 'center',
					justifyContent: 'center',
				}}
				gestureRecognizers={albumCoverGesture.recognizers}>
				{nowPlaying && item && (
					<Animated.View
						initial={HIDDEN}
						animate={settled ? SHOWN : HIDDEN}
						transition={EXPAND}
						layout={{ height: '100%', aspectRatio: 1 }}>
						<View
							layout={{ flex: 1 }}
							style={{
								cornerRadius: Math.log(height || 1),
								boxShadow: supportedShadow([
									{
										offsetX: 0,
										offsetY: 2,
										blurRadius: height / 10,
										spreadDistance: height / 25,
										color: shadowColor,
									},
								]),
							}}>
							<ItemImage
								item={item}
								testID='player-image-test-id'
								imageOptions={{ maxWidth: 800, maxHeight: 800 }}
							/>
						</View>
					</Animated.View>
				)}
			</View>
		</View>
	)
}
