import React from 'react'
import type { BaseItemDto, MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import JText from '../../Global/components/text'
import { formatContainerName } from '../../../utils/audio/quality-badge'
import { openAudioSpecsSheet } from '../../../stores/audio-specs'
import { parseBitrateFromTranscodingUrl } from '../../../utils/audio/transcoding'
import { BUTTON_PRESS_STYLES } from '../../../configs/styling/elements'
import { useIsDownloaded } from '../../../hooks/downloads'
import { usePressable } from '../../../theme/pressable'
import { sizableTextMetrics } from '../../../theme/tokens'
import { View } from 'unistyles'
import { shared, themed } from '../../../theme/styles'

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

	const bitrate =
		(transcodingUrl && parseBitrateFromTranscodingUrl(transcodingUrl)) ||
		mediaSourceInfo.Bitrate

	const isDownloaded = useIsDownloaded(item.Id)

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
	const style = shared.pill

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

	return (
		<View
			gestureRecognizers={pressable}
			layout={layout}
			style={[themed.background('primary'), style]}>
			{label}
		</View>
	)
}
