import React from 'react'
import { useTheme, View, ZStack } from 'tamagui'
import { LinearGradient } from 'tamagui/linear-gradient'
import { useWindowDimensions } from 'react-native'
import { Blurhash } from 'react-native-blurhash'
import useIsLightMode from '../../../hooks/use-is-light-mode'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { getBlurhashFromDto } from '../../../utils/parsing/blurhash'
import { useCurrentTrack } from '../../../stores/player/queue'
import usePlayerStore from '../../../stores/player'

interface BlurredBackgroundProps {
	pageHeight: number
}

export default function BlurredBackground({
	pageHeight,
}: BlurredBackgroundProps): React.JSX.Element {
	const currentTrack = useCurrentTrack()
	const item = currentTrack && getTrackDto(currentTrack)

	const { width, height } = useWindowDimensions()

	const theme = useTheme()

	// Get blurhash safely
	const blurhash = item && getBlurhashFromDto(item)

	const isLightMode = useIsLightMode()

	const { displayLyrics } = usePlayerStore()

	// Define styles
	const blurhashStyle = {
		width: width,
		height,
	}

	// Use theme colors so the gradient follows the active color preset
	const darkGradientColors = [
		'black',
		'black75',
		!displayLyrics ? 'transparent' : 'black75',
		'black75',
		'black',
		'black',
	]

	return (
		<ZStack position='absolute' inset={0} flex={1}>
			{blurhash && <Blurhash blurhash={blurhash} style={blurhashStyle} decodeAsync />}

			{isLightMode ? (
				<View
					inset={0}
					position='absolute'
					backgroundColor={theme.background.val}
					width={width}
					height={pageHeight}
					opacity={0.5}
				/>
			) : (
				<LinearGradient
					colors={darkGradientColors}
					width={width}
					height={height}
					position='absolute'
					inset={0}
					transition='medium'
				/>
			)}
		</ZStack>
	)
}
