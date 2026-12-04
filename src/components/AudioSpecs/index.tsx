import { MediaSourceInfo } from '@jellyfin/sdk/lib/generated-client'
import { ListItem, Sheet, SizableText, View, YGroup } from 'tamagui'
import Icon from '../Global/components/icon'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEffect } from 'react'
import { parseBitrateFromTranscodingUrl } from '../../utils/audio/transcoding'
import { SourceType } from '../../types/JellifyTrack'
import { capitalize } from 'lodash'
import { useTranslation } from 'react-i18next'
import ModalHeader from '../Global/components/modal-header'
import {
	AudioSpecsSheetParams,
	closeAudioSpecsSheet,
	useAudioSpecsSheet,
} from '../../stores/audio-specs'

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
			transition='quickLessBouncy'
		>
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
		<View paddingBottom={bottom}>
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

function MediaSourceInfoView({
	mediaInfo,
	type,
}: {
	mediaInfo: MediaSourceInfo
	type: SourceType
}): React.JSX.Element {
	const { t } = useTranslation()

	const { Bitrate, Container, TranscodingUrl, TranscodingContainer } = mediaInfo

	const bitrate = TranscodingUrl ? parseBitrateFromTranscodingUrl(TranscodingUrl) : Bitrate
	const container = TranscodingContainer || Container

	useEffect(() => {}, [])

	return (
		<YGroup>
			<ListItem justifyContent='flex-start'>
				<SizableText fontWeight='6'>{`${capitalize(type)} Specs`}</SizableText>
			</ListItem>
			<ListItem gap='2' justifyContent='flex-start'>
				<Icon
					size='7'
					name={type === 'download' ? 'file-music' : 'radio-tower'}
					color='primary'
				/>

				<SizableText fontWeight='6'>
					{type === 'download'
						? t('audioSpecs.downloadedFile')
						: TranscodingUrl
							? t('audioSpecs.transcodedStream')
							: t('audioSpecs.directStream')}
				</SizableText>
			</ListItem>
			{bitrate && (
				<YGroup.Item>
					<ListItem gap='2' justifyContent='flex-start'>
						<Icon size='7' name='sine-wave' color={'primary'} />

						<SizableText
							fontWeight='6'
							fontVariant={['tabular-nums']}
						>{`${Math.floor(bitrate / 1000)}kbps`}</SizableText>
					</ListItem>
				</YGroup.Item>
			)}

			{container && (
				<YGroup.Item>
					<ListItem gap='2' justifyContent='flex-start'>
						<Icon size='7' name='music-box-outline' color={'primary'} />

						<SizableText fontWeight='6'>{container.toUpperCase()}</SizableText>
					</ListItem>
				</YGroup.Item>
			)}
		</YGroup>
	)
}
