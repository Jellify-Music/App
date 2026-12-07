import React, { useEffect, useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { Platform } from 'nitro-ui-core'
import { Presets } from 'app-hapticpresets'
import { calculateRunTimeFromSeconds, RunTimeSeconds } from '../../Global/utils/time-codes'
import { useProgress } from '../../../player'
import QualityBadge from './quality-badge'
import { useDisplayAudioQualityBadge } from '../../../stores/settings/player'
import { useCurrentTrack } from '../../../stores/player/queue'
import Slider, { SLIDER_HIT_SLOP } from '../../Global/components/slider'
import { Easing, useAnimatedValue } from '../../Global/utils/Animated'
import getTrackDto, { getTrackMediaSourceInfo } from '../../../utils/mapping/track-extra-payload'
import useAppActive from '../../../hooks/use-app-active'
import seekTo from '../../../player/controls/seek'
import JText from '../../Global/components/text'
import { useTheme } from '../../../theme/ThemeProvider'
import { getTokenValue } from '../../../theme/helpers'
import { sizableTextMetrics, spaceTokens } from '../../../theme/tokens'

interface ScrubberProps {
	onSeekComplete?: (position: number) => void
}

// Upstream's slider takes touches past the track ends on Android only, so iOS contains just its vertical slop
const sliderSlopBox =
	Platform.OS === 'ios'
		? { marginVertical: -SLIDER_HIT_SLOP, paddingVertical: SLIDER_HIT_SLOP }
		: { margin: -SLIDER_HIT_SLOP, padding: SLIDER_HIT_SLOP }

export default function Scrubber({ onSeekComplete }: ScrubberProps = {}): React.JSX.Element {
	const isAppActive = useAppActive()

	const nowPlaying = useCurrentTrack()

	const { position, totalDuration } = useProgress()

	const isSeeking = useRef<boolean>(false)
	const lastDisplaySecond = useRef<number>(Math.round(position))

	const displayPosition = useAnimatedValue(0)
	const [positionRunTimeText, setPositionRunTimeText] = useState<string>(
		calculateRunTimeFromSeconds(position),
	)
	const [displayAudioQualityBadge] = useDisplayAudioQualityBadge()

	const theme = useTheme()

	const item = getTrackDto(nowPlaying)

	const mediaInfo = getTrackMediaSourceInfo(nowPlaying)

	const handleDisplaySecondChange = (second: number) => {
		if (lastDisplaySecond.current === second) return
		lastDisplaySecond.current = second
		setPositionRunTimeText(calculateRunTimeFromSeconds(second))

		if (isSeeking.current) Presets.wisp()
	}

	useEffect(
		() => displayPosition.subscribe((value) => handleDisplaySecondChange(Math.round(value))),
		[displayPosition],
	)

	useEffect(() => {
		if (!isSeeking.current && isAppActive) {
			lastDisplaySecond.current = Math.round(position)
			setPositionRunTimeText(calculateRunTimeFromSeconds(position))

			displayPosition.timing(position, {
				duration: Math.round(Math.abs(displayPosition.value - position)) === 1 ? 1000 : 100,
				easing: Easing.linear,
			})
		}
	}, [position, isAppActive])

	const handleValueChange = async (value: number) => {
		await seekTo(value)
		onSeekComplete?.(value)
	}

	return (
		<View
			layout={{
				alignItems: 'stretch',
				gap: spaceTokens['4'],
				...sliderSlopBox,
			}}>
			<Slider
				value={displayPosition}
				maxValue={totalDuration}
				backgroundColor={theme.neutral}
				color={theme.primary}
				onValueChange={handleValueChange}
				thumbWidth={getTokenValue('3')!}
				trackHeight={getTokenValue('2')!}
				gestureActiveRef={isSeeking}
				thumbShadowColor='black'
			/>

			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'space-between',
				}}>
				<View layout={{ flex: 1 }}>
					<JText
						fontSize='2'
						fontWeight='6'
						textAlign='start'
						fontVariant={['tabular-nums']}
						{...sizableTextMetrics('2')}>
						{positionRunTimeText}
					</JText>
				</View>

				<View layout={{ alignItems: 'center', justifyContent: 'center', flex: 2 }}>
					{nowPlaying && mediaInfo && displayAudioQualityBadge ? (
						<QualityBadge item={item!} mediaSourceInfo={mediaInfo} />
					) : (
						<View />
					)}
				</View>

				<View layout={{ flex: 1 }}>
					<RunTimeSeconds alignment='right'>{totalDuration}</RunTimeSeconds>
				</View>
			</View>
		</View>
	)
}
