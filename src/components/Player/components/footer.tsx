import React from 'react'
import { View } from 'nitro-ui-renderer'
import { useTranslation } from 'react-i18next'
import usePlayerStore, { useDisplayLyrics } from '../../../stores/player'
import Icon from '../../Global/components/icon'
import useRawLyrics from '../../../api/queries/lyrics'
import { useIsCasting } from '../../../stores/player/engine'
import { openAudioOutputSheet } from '../../../stores/audio-output'
import { usePlayerContext } from '../../../providers/Player'

// Contains the output button's touch area, which reaches past the row's edges (#575)
const ROW_HIT_SLOP = 8

export default function Footer(): React.JSX.Element {
	const { scrollViewRef, pageHeight } = usePlayerContext()

	const { t } = useTranslation()

	const isCasting = useIsCasting()

	const displayLyrics = useDisplayLyrics()

	const rawLyricsQuery = useRawLyrics()

	const displayLyricsAvailable = rawLyricsQuery.data || displayLyrics

	const onLyricsPress = () => {
		usePlayerStore.setState({ displayLyrics: !displayLyrics })
	}

	return (
		<View
			layout={{
				flexDirection: 'row',
				justifyContent: 'center',
				alignItems: 'center',
				gap: 13,
				margin: -ROW_HIT_SLOP,
				padding: ROW_HIT_SLOP,
			}}>
			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'center',
					justifyContent: 'flex-start',
					flex: 1,
				}}>
				<Icon
					size='7'
					testID='queue-button-test-id'
					name='playlist-music'
					onPress={() =>
						scrollViewRef.current?.scrollTo({ x: 0, y: pageHeight, animated: true })
					}
				/>
			</View>

			<View
				layout={{
					flex: 1,
					width: 18,
					height: 18,
					minWidth: 18,
					minHeight: 18,
				}}
			/>

			{displayLyricsAvailable && (
				<Icon
					size='7'
					name='comment-quote-outline'
					onPress={onLyricsPress}
					color={displayLyrics ? 'primary' : 'color'}
				/>
			)}

			<Icon
				size='7'
				name={isCasting ? 'cast-audio' : 'speaker-wireless'}
				color={isCasting ? 'primary' : 'color'}
				accessibilityLabel={t('audioOutput.open')}
				onPress={openAudioOutputSheet}
			/>
		</View>
	)
}
