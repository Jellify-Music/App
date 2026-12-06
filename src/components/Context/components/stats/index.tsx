import { useTranslation } from 'react-i18next'
import { closeContextSheet } from '../../../../stores/context'
import { openAudioSpecsSheet } from '../../../../stores/audio-specs'
import ContextMenuRow from '..'
import type { ContextMenuRowImageProp } from '../types'
import type { StatsMenuRowProps } from './types'

const IMAGE_PROP: ContextMenuRowImageProp = {
	iconName: 'sine-wave',
}

export default function StatsMenuRow({
	item,
	streamingMediaSourceInfo,
	downloadedMediaSourceInfo,
}: StatsMenuRowProps): React.JSX.Element {
	const { t } = useTranslation()

	const onPress = () => {
		closeContextSheet()
		openAudioSpecsSheet({
			item,
			streamingMediaSourceInfo,
			downloadedMediaSourceInfo,
		})
	}

	return (
		<ContextMenuRow
			onPress={onPress}
			imageProp={IMAGE_PROP}
			label={t('context.openAudioSpecs')}
		/>
	)
}
