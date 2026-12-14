import { useTranslation } from 'react-i18next'
import { capitalize } from 'lodash'
import { View } from 'nitro-ui-renderer'
import type { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import Icon from '../Global/components/icon'
import SheetContent from '../Global/components/sheet-content'
import ModalHeader from '../Global/components/modal-header'
import JText from '../Global/components/text'
import { sizableTextMetrics } from '../../theme/tokens'
import type { SourceType } from '../../types/JellifyTrack'
import { type AudioSpecsSheetParams, useAudioSpecsSheet } from '../../stores/audio-specs'
import { useLastDefined } from '../../screens/sheets'
import { useSheetBottomInset } from '../../providers/WindowSafeArea'
import { getMediaSourceSpecs } from './specs'

/**
 * Audio specs sheet. A native sheet on the root stack, opened via {@link openAudioSpecsSheet}.
 */
export default function AudioSpecsSheet(): React.JSX.Element {
	const params = useLastDefined(useAudioSpecsSheet())

	return params ? <AudioSpecs {...params} /> : <></>
}

function AudioSpecs({
	item,
	streamingMediaSourceInfo,
	downloadedMediaSourceInfo,
}: AudioSpecsSheetParams): React.JSX.Element {
	const bottom = useSheetBottomInset()

	return (
		<SheetContent>
			<View layout={{ paddingBottom: bottom }}>
				<ModalHeader item={item} />
				{streamingMediaSourceInfo && (
					<MediaSourceInfoView type='stream' mediaInfo={streamingMediaSourceInfo} />
				)}

				{downloadedMediaSourceInfo && (
					<MediaSourceInfoView type='download' mediaInfo={downloadedMediaSourceInfo} />
				)}
			</View>
		</SheetContent>
	)
}

const ROW_LAYOUT = {
	flexDirection: 'row',
	alignItems: 'center',
	justifyContent: 'flex-start',
	width: '100%',
	minHeight: 43,
	paddingHorizontal: 16,
	gap: 7,
} as const

const TITLE_ROW_LAYOUT = { ...ROW_LAYOUT, minHeight: 36 } as const

function SpecRow({
	icon,
	children,
	tabular,
}: {
	icon: 'file-music' | 'radio-tower' | 'sine-wave' | 'music-box-outline'
	children: string
	tabular?: boolean
}): React.JSX.Element {
	return (
		<View layout={ROW_LAYOUT}>
			<Icon size='7' name={icon} color='primary' />
			<JText
				fontSize='4'
				fontWeight='6'
				{...(tabular ? { fontVariant: ['tabular-nums'] as const } : {})}
				{...sizableTextMetrics('4')}>
				{children}
			</JText>
		</View>
	)
}

function MediaSourceInfoView({
	mediaInfo,
	type,
}: {
	mediaInfo: MediaSourceInfo
	type: SourceType
}): React.JSX.Element {
	const { t } = useTranslation()

	const { bitrate, container, transcoded } = getMediaSourceSpecs(mediaInfo)

	return (
		<View>
			<View layout={TITLE_ROW_LAYOUT}>
				<JText fontSize='4' fontWeight='6' {...sizableTextMetrics('4')}>
					{`${capitalize(type)} Specs`}
				</JText>
			</View>
			<SpecRow icon={type === 'download' ? 'file-music' : 'radio-tower'}>
				{type === 'download'
					? t('audioSpecs.downloadedFile')
					: transcoded
						? t('audioSpecs.transcodedStream')
						: t('audioSpecs.directStream')}
			</SpecRow>
			{bitrate && (
				<SpecRow icon='sine-wave' tabular>
					{`${Math.floor(bitrate / 1000)}kbps`}
				</SpecRow>
			)}

			{container && <SpecRow icon='music-box-outline'>{container.toUpperCase()}</SpecRow>}
		</View>
	)
}
