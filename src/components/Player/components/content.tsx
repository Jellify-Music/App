import React, { useEffect, useRef, useState } from 'react'
import { View, type ViewRef } from 'nitro-ui-renderer'
import usePlayerStore from '../../../stores/player'
import { useCurrentTrack } from '../../../stores/player/queue'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { useAlbumCoverGesture } from '../../../hooks/gestures/player'
import { supportedShadow } from '../../../utils/shadows'
import { useTheme } from '../../../theme/ThemeProvider'
import Lyrics from '../../Lyrics/lyrics'
import ItemImage from '../../Global/components/image'
import FadeInView from '../../Miniplayer/fade-in-view'
import { applyScale, useAnimatedValue, useBoundRef } from '../../Global/utils/Animated'
import { useMeasureOnLayout } from '../../../hooks/use-measure-on-layout'
import { usePlayerContext } from '../../../providers/Player'
import { PLAYER_HORIZONTAL_INSET } from '../../../configs/styling/dimensions'

const INITIAL_ARTWORK_SIZE = 200
const SNAPPY_SPRING = { damping: 110, mass: 4, stiffness: 900 }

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

	const container = useRef<ViewRef>(null)
	const shownSize = useRef(INITIAL_ARTWORK_SIZE)
	const [size, setSize] = useState(INITIAL_ARTWORK_SIZE)

	const scale = useAnimatedValue(1)
	const bindScale = useBoundRef(scale, applyScale)

	const measure = () => {
		const measured = container.current?.getFrame().height ?? 0
		if (measured > 0 && measured !== shownSize.current) {
			scale.set(shownSize.current / measured)
			shownSize.current = measured
			setSize(measured)
		}
		return measured
	}

	// The pager sets the page height after the sheet resizes, often once the artwork has been measured
	useMeasureOnLayout(measure, pageHeight)

	useEffect(() => {
		if (scale.value !== 1) scale.spring(1, SNAPPY_SPRING)
	}, [size, scale])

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
					<FadeInView>
						<View ref={bindScale}>
							<View
								layout={{ width: size, height: size }}
								style={{
									cornerRadius: Math.log(size),
									boxShadow: supportedShadow([
										{
											offsetX: 0,
											offsetY: 2,
											blurRadius: size / 10,
											spreadDistance: size / 25,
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
						</View>
					</FadeInView>
				)}
			</View>
		</View>
	)
}
