import { Spacer, useTheme, XStack, YStack } from 'tamagui'
import usePlayerStore, { useDisplayLyrics } from '../../../stores/player'
import Icon from '../../Global/components/icon'
import { ICON_PRESS_STYLES } from '../../../configs/styling/elements'
import { CastButton, CastState } from 'react-native-nitro-player'
import { StyleSheet } from 'react-native'
import useRawLyrics from '../../../api/queries/lyrics'
import { IS_FOSS_BUILD } from '../../../configs/config'
import { usePlayerContext } from '../../../providers/Player'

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
		<XStack justifyContent='center' alignItems='center' gap='3'>
			<XStack alignItems='center' justifyContent='flex-start' flex={1}>
				<Icon
					size='7'
					testID='queue-button-test-id'
					name='playlist-music'
					onPress={() =>
						scrollViewRef.current?.scrollTo({ x: 0, y: pageHeight, animated: true })
					}
					{...ICON_PRESS_STYLES}
				/>
			</XStack>

			<Spacer flex={1} />

			{displayLyricsAvailable && (
				<Icon
					size='7'
					name='comment-quote-outline'
					onPress={onLyricsPress}
					{...ICON_PRESS_STYLES}
					opacity='1 hover:0.8 press:0.6 enter:0 exit:0'
					transition={'quick'}
					color={displayLyrics ? 'primary' : 'color'}
				/>
			)}

			{/* FOSS builds ship without Google Cast */}
			{!IS_FOSS_BUILD && (
				<YStack alignItems='center' justifyContent='center'>
					{/* nitro-player Cast button — opens the native device picker and
					    reflects the live connection state. */}
					<CastButton
						style={styles.castButton}
						size={28}
						color={theme.color.val}
						activeColor={theme.primary.val}
						hideWhenNoDevices={false}
						renderIcon={CastIcon}
					/>
				</YStack>
			)}
		</XStack>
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

const styles = StyleSheet.create({
	castButton: {
		flex: 1,
		paddingHorizontal: 4,
	},
})
