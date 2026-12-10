import React from 'react'
import { View } from 'nitro-ui-renderer'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import ItemImage from '../../Global/components/image'
import Blurhash from '../../Global/components/blurhash'
import useIsLightMode from '../../../hooks/use-is-light-mode'
import getTrackDto from '../../../utils/mapping/track-extra-payload'
import { getBlurhashFromDto } from '../../../utils/parsing/blurhash'
import { useCurrentTrack } from '../../../stores/player/queue'
import { useDisplayLyrics } from '../../../stores/player'
import { useTheme } from '../../../theme/ThemeProvider'
import { colorTokens } from '../../../theme/tokens'

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const

interface BlurredBackgroundProps {
	pageHeight: number
}

export default function BlurredBackground({
	pageHeight,
}: BlurredBackgroundProps): React.JSX.Element {
	const currentTrack = useCurrentTrack()
	const item = currentTrack && getTrackDto(currentTrack)

	return (
		<View layout={FILL}>
			{item &&
				(isLiquidGlassSupported ? (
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
			<LiquidGlassView effect='regular' interactive={false} layout={FILL} />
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

function BackgroundOverlay({ pageHeight }: BackgroundOverlayProps): React.JSX.Element {
	const theme = useTheme()

	const isLightMode = useIsLightMode()

	const displayLyrics = useDisplayLyrics()

	const darkGradientColors = [
		colorTokens.black,
		colorTokens.black75,
		!displayLyrics ? 'transparent' : colorTokens.black75,
		colorTokens.black75,
		colorTokens.black,
		colorTokens.black,
	]

	return isLightMode ? (
		<View
			layout={{ ...FILL, height: pageHeight }}
			style={{ background: theme.background, opacity: 0.5 }}
		/>
	) : (
		<View
			layout={FILL}
			style={{ background: { type: 'linear-gradient', colors: darkGradientColors } }}
		/>
	)
}
