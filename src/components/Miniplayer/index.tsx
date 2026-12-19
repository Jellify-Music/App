import React from 'react'
import { View, useRootContext, type ViewRef } from 'nitro-ui-renderer'
import { useNowPlaying } from 'nitro-ui-player'
import type { BottomAccessoryPlacement } from 'nitro-ui-navigation'
import { useTranslation } from 'react-i18next'
import usePlayerStore from '../../stores/player'
import { useCurrentTrack } from '../../stores/player/queue'
import getTrackDto, { getTypedExtraPayload } from '../../utils/mapping/track-extra-payload'
import { ICON_PRESS_STYLES } from '../../configs/styling/elements'
import { PAN_GESTURE_THRESHOLD } from '../../configs/gesturing/miniplayer'
import { previous, skip } from '../../player/controls'
import {
	useCompetingGestures,
	usePanGesture,
	usePressGesture,
	type Gesture,
} from '../../hooks/gestures'
import { useReducedMotion } from '../../hooks/use-reduced-motion'
import { useTheme } from '../../theme/ThemeProvider'
import { fontSizeTokens, sizableTextMetrics } from '../../theme/tokens'
import { PlayPauseIcon } from '../Player/components/buttons'
import ItemImage from '../Global/components/image'
import { ICON_HIT_SLOP } from '../Global/components/icon'
import JText from '../Global/components/text'
import { Ticker } from '../Global/utils/Animated/text'
import {
	applyOpacity,
	applyTranslateY,
	useAnimatedValue,
	useBoundRef,
} from '../Global/utils/Animated'
import FadeInView from './fade-in-view'
import MiniPlayerProgress from './progress'
import { Platform } from 'nitro-ui-core'

const PRESS_SPRING = { duration: 0.22, dampingRatio: 0.7 }
const PLAY_PAUSE_WIDTH = 7 + fontSizeTokens['8'] + ICON_HIT_SLOP
const textMetrics = sizableTextMetrics('2')
const songInfoMetrics = sizableTextMetrics('2', {}, 18)

/**
 * In the Liquid Glass tab bar accessory (`placement` `tabBar` or `inline`, iOS 26 and later) the glass is the
 * background and UIKit sizes and animates the accessory, so the mini player fills it without its own background,
 * progress bar or slide-in, and rounds its artwork to match the capsule. Inline, beside the minimized tab bar,
 * it drops the artist line to fit the narrower capsule.
 */
export default function Miniplayer({
	placement = 'aboveTabBar',
}: {
	placement?: BottomAccessoryPlacement
}): React.JSX.Element | null {
	const inTabBar = placement !== 'aboveTabBar'
	const inline = placement === 'inline'
	const { t } = useTranslation()

	const nowPlaying = useCurrentTrack()
	const item = getTrackDto(nowPlaying)
	const payload = getTypedExtraPayload(nowPlaying)

	const theme = useTheme()

	const setPlayerOpen = usePlayerStore((state) => state.setPlayerOpen)

	const reducedMotion = useReducedMotion()
	const rootContext = useRootContext()
	const slide = useAnimatedValue(0)
	const bindSlide = useBoundRef(slide, applyTranslateY)
	/**
	 * Above the tab bar (Android and iOS before 26) the accessory is layered over the tab bar, so the slide-in is
	 * clipped to the mini player's own bounds (see the `overflow: 'hidden'` wrapper below) to make it rise out of
	 * the tab bar's top edge rather than sweep across it.
	 */
	const slideIn = (view: ViewRef | null) => {
		bindSlide(view)
		if (!view || reducedMotion || inTabBar) return
		slide.set(view.getFrame().height || rootContext.view.getFrame().height)
		slide.spring(0)
	}

	const opacity = useAnimatedValue(ICON_PRESS_STYLES.rest)
	const opacityRef = useBoundRef(opacity, applyOpacity)
	const setPressed = (pressed: boolean) =>
		opacity.springFor(
			pressed ? ICON_PRESS_STYLES.press : ICON_PRESS_STYLES.rest,
			PRESS_SPRING.duration,
			PRESS_SPRING.dampingRatio,
		)

	const handleSwipe = (direction: string) => {
		if (direction === 'Swiped Left') {
			skip(undefined)
		} else if (direction === 'Swiped Right') {
			previous()
		} else if (direction === 'Swiped Up') {
			setPlayerOpen(true)
		}
	}

	const pan = usePanGesture({
		onDeactivate: (event) => {
			if (event.translationX > PAN_GESTURE_THRESHOLD) handleSwipe('Swiped Right')
			else if (event.translationX < -PAN_GESTURE_THRESHOLD) handleSwipe('Swiped Left')
			else if (event.translationY < -PAN_GESTURE_THRESHOLD) handleSwipe('Swiped Up')
		},
	})

	const press = usePressGesture({
		onBegin: () => setPressed(true),
		onDeactivate: () => setPlayerOpen(true),
		onFinalize: () => setPressed(false),
	})

	useCompetingGestures(pan, press)

	if (!nowPlaying) return null

	if (!item) {
		return (
			<View
				layout={{
					padding: 7,
					alignItems: 'center',
					justifyContent: 'center',
				}}
				style={{ background: theme.background }}>
				<JText {...textMetrics}> </JText>
			</View>
		)
	}

	const customBlurhash = typeof payload?.blurhash === 'string' ? payload.blurhash : undefined

	return (
		<View
			testID='miniplayer-test-id'
			gestureRecognizers={pan.recognizers}
			layout={inTabBar ? { flex: 1 } : { overflow: 'hidden' }}>
			<View ref={slideIn} layout={inTabBar ? { flex: 1 } : undefined}>
				<View
					ref={opacityRef}
					style={inTabBar ? undefined : { background: theme.background }}
					layout={inTabBar ? { flex: 1, justifyContent: 'center' } : undefined}>
					{inTabBar ? null : <MiniPlayerProgress />}
					<View
						layout={{
							flexDirection: 'row',
							alignItems: 'center',
							paddingHorizontal: 7,
							paddingVertical: Platform.select({
								ios: inTabBar ? 0 : 7,
								android: 7,
							}),
						}}>
						<View layout={{ justifyContent: 'center', alignItems: 'center' }}>
							<FadeInView>
								<ItemImage
									key={item.AlbumId}
									item={item}
									{...(customBlurhash === undefined ? {} : { customBlurhash })}
									width='3'
									height='3'
									circular={inTabBar}
									imageOptions={{ maxWidth: 120, maxHeight: 120 }}
									elevate
								/>
							</FadeInView>
						</View>

						<View
							layout={{
								justifyContent: 'center',
								marginHorizontal: 7,
								flex: 1,
							}}>
							<FadeInView key={`${nowPlaying.id}-mini-player-song-info`}>
								<Ticker>
									<JText fontWeight='6' fontSize='2' {...songInfoMetrics}>
										{nowPlaying.title ?? t('player.nothingPlaying')}
									</JText>
								</Ticker>

								{inline ? null : (
									<Ticker>
										<JText
											fontSize='2'
											fontWeight='6'
											color={'primary'}
											{...songInfoMetrics}>
											{nowPlaying.artist ?? t('placeholders.unknownArtist')}
										</JText>
									</Ticker>
								)}
							</FadeInView>
						</View>

						<View
							layout={{
								justifyContent: 'center',
								alignItems: 'center',
								flexShrink: 1,
							}}>
							<PlayPauseIcon />
						</View>
					</View>
					<PressArea press={press} />
				</View>
			</View>
		</View>
	)
}

function PressArea({ press }: { press: Gesture }): React.JSX.Element {
	const { currentState } = useNowPlaying()

	return (
		<View
			layout={{
				position: 'absolute',
				left: 0,
				top: 0,
				bottom: 0,
				right: currentState === 'buffering' ? 0 : PLAY_PAUSE_WIDTH,
			}}
			gestureRecognizers={press.recognizers}
		/>
	)
}
