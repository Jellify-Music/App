import React from 'react'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import type { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import JText from '../../Global/components/text'
import { formatContainerName } from '../../../utils/audio/quality-badge'
import { openAudioSpecsSheet } from '../../../stores/audio-specs'
import { parseBitrateFromTranscodingUrl } from '../../../utils/audio/transcoding'
import { BUTTON_PRESS_STYLES } from '../../../configs/styling/elements'
import { useIsDownloaded } from '../../../hooks/downloads'
import { usePressable } from '../../../theme/pressable'
import { useTheme } from '../../../theme/ThemeProvider'
import { glassTint } from '../../../utils/glass'
import { sizableTextMetrics } from '../../../theme/tokens'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

interface QualityBadgeProps {
	item: BaseItemDto
	mediaSourceInfo: MediaSourceInfo
}

export default function QualityBadge({
	item,
	mediaSourceInfo,
}: QualityBadgeProps): React.JSX.Element {
	const container = mediaSourceInfo.TranscodingContainer || mediaSourceInfo.Container
	const transcodingUrl = mediaSourceInfo.TranscodingUrl

	const bitrate = transcodingUrl
		? parseBitrateFromTranscodingUrl(transcodingUrl)
		: mediaSourceInfo.Bitrate

	const isDownloaded = useIsDownloaded(item.Id)

	const theme = useTheme()

	const pressable = usePressable({
		scale: BUTTON_PRESS_STYLES.press,
		onPress: () => {
			openAudioSpecsSheet({
				item,
				streamingMediaSourceInfo: !isDownloaded ? mediaSourceInfo : undefined,
				downloadedMediaSourceInfo: isDownloaded ? mediaSourceInfo : undefined,
			})
		},
	})

	if (!bitrate || !container) return <></>

	const layout = { justifyContent: 'center', paddingHorizontal: 7 } as const
	const style = { cornerRadius: 5 }

	const label = (
		<JText
			fontSize='2'
			fontWeight='6'
			color='background'
			textAlign='center'
			fontVariant={['tabular-nums']}
			{...sizableTextMetrics('2')}>
			{`${Math.floor(bitrate / 1000)}kbps ${formatContainerName(bitrate, container)}`}
		</JText>
	)

	return isLiquidGlassSupported ? (
		<LiquidGlassView
			effect='regular'
			interactive={false}
			tintColor={glassTint(theme.primary)}
			gestureRecognizers={pressable}
			layout={layout}
			style={style}>
			{label}
		</LiquidGlassView>
	) : (
		<View
			gestureRecognizers={pressable}
			layout={layout}
			style={[themed.background('primary'), style]}>
			{label}
		</View>
	)
}
