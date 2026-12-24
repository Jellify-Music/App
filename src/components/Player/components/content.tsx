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
import { applyScale, Easing, useAnimatedValue, useBoundRef } from '../../Global/utils/Animated'
import { useReducedMotion } from '../../../hooks/use-reduced-motion'
import { useMeasureOnLayout } from '../../../hooks/use-measure-on-layout'
import { usePlayerContext } from '../../../providers/Player'
import { PLAYER_HORIZONTAL_INSET } from '../../../configs/styling/dimensions'

const INITIAL_ARTWORK_SIZE = 200
const EXPAND_FROM_SCALE = 0.8
const EXPAND_MS = 300
const SETTLE_MS = 100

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
	// The measured size only sets its corner radius and shadow.
	const container = useRef<ViewRef>(null)
	const [size, setSize] = useState(INITIAL_ARTWORK_SIZE)

	// An iPad's sheet is as big as the screen until it is presented, so the artwork stays hidden
	// until its size stops changing
	const [settled, setSettled] = useState(false)

	useEffect(() => {
		if (settled) return
		const timer = setTimeout(() => setSettled(true), SETTLE_MS)
		return () => clearTimeout(timer)
	}, [size, settled])

	// Only ever grows into its space, so an interrupted animation can't leave it oversized either
	const reducedMotion = useReducedMotion()
	const scale = useAnimatedValue(reducedMotion ? 1 : EXPAND_FROM_SCALE)
	const bindScale = useBoundRef(scale, applyScale)

	useEffect(() => {
		if (reducedMotion || !settled) return
		scale.timing(1, { duration: EXPAND_MS, easing: Easing.out(Easing.ease) })
		return () => scale.cancel()
	}, [scale, reducedMotion, settled])

	const measure = () => {
		const measured = container.current?.getFrame().height ?? 0
		if (measured > 0) setSize(measured)
		return measured
	}

	// The pager sets the page height after the sheet resizes, often once the artwork has been measured
	useMeasureOnLayout(measure, pageHeight)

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
					<FadeInView layout={{ height: '100%', aspectRatio: 1 }} visible={settled}>
						<View ref={bindScale} layout={{ flex: 1 }}>
							<View
								layout={{ flex: 1 }}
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
