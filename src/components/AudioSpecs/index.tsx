import { useTranslation } from 'react-i18next'
import { capitalize } from 'lodash'
import { View, useSafeAreaInsets } from 'nitro-ui-renderer'
import type { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import Icon from '../Global/components/icon'
import ModalHeader from '../Global/components/modal-header'
import Sheet from '../Global/components/sheet'
import JText from '../Global/components/text'
import { sizableTextMetrics, sizeTokens, spaceTokens } from '../../theme/tokens'
import type { SourceType } from '../../types/JellifyTrack'
import {
	type AudioSpecsSheetParams,
	closeAudioSpecsSheet,
	useAudioSpecsSheet,
} from '../../stores/audio-specs'
import { getMediaSourceSpecs } from './specs'

/**
 * Audio specs sheet. Mounted alongside the player in {@link App}, and opened
 * via {@link openAudioSpecsSheet}.
 */
export default function AudioSpecsSheet(): React.JSX.Element {
	const params = useAudioSpecsSheet()

	return (
		<Sheet
			open={!!params}
			snapPointsMode='fit'
			modal
			dismissOnOverlayPress
			dismissOnSnapToBottom
			onOpenChange={(open: boolean) => !open && closeAudioSpecsSheet()}
			transition='quickLessBouncy'>
			<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
			<Sheet.Background backgroundColor='background' />
			<Sheet.Container>{params && <AudioSpecs {...params} />}</Sheet.Container>
		</Sheet>
	)
}

function AudioSpecs({
	item,
	streamingMediaSourceInfo,
	downloadedMediaSourceInfo,
}: AudioSpecsSheetParams): React.JSX.Element {
	const { bottom } = useSafeAreaInsets()

	return (
		<View layout={{ paddingBottom: bottom }}>
			<ModalHeader item={item} />
			{streamingMediaSourceInfo && (
				<MediaSourceInfoView type='stream' mediaInfo={streamingMediaSourceInfo} />
			)}

			{downloadedMediaSourceInfo && (
				<MediaSourceInfoView type='download' mediaInfo={downloadedMediaSourceInfo} />
			)}
		</View>
	)
}

const ROW_LAYOUT = {
	flexDirection: 'row',
	alignItems: 'center',
	justifyContent: 'flex-start',
	width: '100%',
	minHeight: 43,
	paddingHorizontal: spaceTokens['3-5'],
	gap: spaceTokens['2'],
} as const

const TITLE_ROW_LAYOUT = { ...ROW_LAYOUT, minHeight: sizeTokens['3'] } as const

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
