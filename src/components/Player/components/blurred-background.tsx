import React from 'react'
import { View } from 'nitro-ui-renderer'
import { Surface, useMaterial } from 'dorisha/material'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import ItemImage from '../../Global/components/image'
import Blurhash from '../../Global/components/blurhash'
import useIsLightMode from '../../../hooks/use-is-light-mode'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { getBlurhashFromDto } from '../../../utils/parsing/blurhash'
import { useCurrentTrack } from '../../../stores/player/queue'
import { useDisplayLyrics } from '../../../stores/player'
import { useTheme } from '../../../theme/ThemeProvider'

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const

interface BlurredBackgroundProps {
	pageHeight: number
}

export default function BlurredBackground({
	pageHeight,
}: BlurredBackgroundProps): React.JSX.Element {
	const currentTrack = useCurrentTrack()
	const item = currentTrack && getTrackDto(currentTrack)
	const glass = useMaterial('backdrop').kind === 'glass'

	return (
		<View layout={FILL}>
			{item &&
				(glass ? (
					<LiquidGlassBackgroundImage item={item} />
				) : (
					<BlurhashBackground item={item} />
				))}

			<BackgroundOverlay pageHeight={pageHeight} />
		</View>
	)
}

interface BackgroundProps {
	item: BaseItemDto
}

function LiquidGlassBackgroundImage({ item }: BackgroundProps): React.JSX.Element {
	return (
		<View layout={FILL}>
			<ItemImage item={item} cornered imageOptions={{ maxWidth: 800, maxHeight: 800 }} />
			<Surface material='backdrop' layout={FILL} />
		</View>
	)
}

function BlurhashBackground({ item }: BackgroundProps): React.JSX.Element {
	const blurhash = getBlurhashFromDto(item)

	return blurhash ? <Blurhash blurhash={blurhash} layout={FILL} decodeAsync /> : <></>
}

interface BackgroundOverlayProps {
	pageHeight: number
}

// Black, not the theme background: Dark mode's grey background disappears against the dark
// artwork backdrop, so the gradient and the dimming behind lyrics no longer show
const BLACK = '#000000'
const BLACK_75 = 'rgba(0, 0, 0, 0.75)'

function BackgroundOverlay({ pageHeight }: BackgroundOverlayProps): React.JSX.Element {
	const { background } = useTheme()

	const isLightMode = useIsLightMode()

	const displayLyrics = useDisplayLyrics()

	const darkGradientColors = [
		BLACK,
		BLACK_75,
		!displayLyrics ? 'transparent' : BLACK_75,
		BLACK_75,
		BLACK,
		BLACK,
	]

	return isLightMode ? (
		<View layout={{ ...FILL, height: pageHeight }} style={{ background, opacity: 0.5 }} />
	) : (
		<View
			layout={FILL}
			style={{ background: { type: 'linear-gradient', colors: darkGradientColors } }}
		/>
	)
}
