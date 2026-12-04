import { Paragraph, Spacer, Square, XStack, YStack } from 'tamagui'
import { StyleSheet } from 'react-native'
import { usePlayerContext } from '../../../providers/Player'
import Icon from '../../Global/components/icon'
import { ITEM_ROW_HEIGHT } from '../../../configs/styling/dimensions'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function QueueListHeader() {
	const { t } = useTranslation()

	const { top } = useSafeAreaInsets()

	const { scrollViewRef } = usePlayerContext()

	const onPressUpIcon = () => scrollViewRef.current?.scrollTo({ y: 0 })

	return (
		<XStack
			alignContent='center'
			justifyContent='center'
			paddingHorizontal='2'
			borderBottomWidth='1'
			borderColor='borderColor'
			backgroundColor='background'
			height={ITEM_ROW_HEIGHT}
			marginTop={top}
		>
			<Icon
				width={24}
				size='7'
				name='chevron-up'
				style={styles.icon}
				onPress={onPressUpIcon}
			/>

			<YStack justifyContent='space-evenly' alignContent='center' flex={1} paddingTop='2'>
				<Square
					opacity={0.5}
					backgroundColor='borderColor'
					width='3'
					height='0-5'
					borderRadius='8'
					alignSelf='center'
				/>

				<Paragraph fontSize={'3'} fontWeight='6' textAlign='center'>
					{t('queue.nowPlaying')}
				</Paragraph>
			</YStack>
			<Spacer width={24} />
		</XStack>
	)
}

const styles = StyleSheet.create({
	icon: {
		flexShrink: 1,
		marginVertical: 'auto',
		alignContent: 'center',
		justifyContent: 'center',
	},
})
