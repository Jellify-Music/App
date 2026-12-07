import React from 'react'
import { View } from 'nitro-ui-renderer'
import { CastButton, type CastState } from 'nitro-ui-player'
import usePlayerStore, { useDisplayLyrics } from '../../../stores/player'
import Icon from '../../Global/components/icon'
import useRawLyrics from '../../../api/queries/lyrics'
import { IS_FOSS_BUILD } from '../../../configs/config'
import { usePlayerContext } from '../../../providers/Player'
import { useTheme } from '../../../theme/ThemeProvider'
import { spaceTokens } from '../../../theme/tokens'

// CastButton's touch area reaches this far past the button; its ancestors must contain it (#575)
const CAST_BUTTON_HIT_SLOP = 8

export default function Footer(): React.JSX.Element {
	const { scrollViewRef, pageHeight } = usePlayerContext()

	const theme = useTheme()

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
				gap: spaceTokens['3'],
				margin: -CAST_BUTTON_HIT_SLOP,
				padding: CAST_BUTTON_HIT_SLOP,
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
					width: spaceTokens['4'],
					height: spaceTokens['4'],
					minWidth: spaceTokens['4'],
					minHeight: spaceTokens['4'],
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

			{!IS_FOSS_BUILD && (
				<View
					layout={{
						alignItems: 'center',
						justifyContent: 'center',
						margin: -CAST_BUTTON_HIT_SLOP,
						padding: CAST_BUTTON_HIT_SLOP,
					}}>
					<CastButton
						layout={{ paddingHorizontal: 4 }}
						size={28}
						color={theme.color}
						activeColor={theme.primary}
						hideWhenNoDevices={false}
						renderIcon={CastIcon}
					/>
				</View>
			)}
		</View>
	)
}

interface CastIconProps {
	state: CastState
	isCasting: boolean
}

function CastIcon({ isCasting }: CastIconProps) {
	const color = isCasting ? 'primary' : 'color'

	return <Icon name='cast-audio' size='7' color={color} />
}
