import { View } from 'nitro-ui-renderer'
import Icon from '../Global/components/icon'
import JText from '../Global/components/text'
import { usePressable } from '../../theme/pressable'
import { lineBoxMetrics } from '../../theme/tokens'

export default function ArtistSectionHeader({
	title,
	onPress,
}: {
	title: string
	onPress?: (() => void) | undefined
}) {
	const press = usePressable(onPress ? { onPress, opacity: 0.6 } : {})

	return (
		<View
			gestureRecognizers={press}
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				paddingHorizontal: 7,
				paddingTop: 14,
				paddingBottom: 6,
			}}>
			<JText fontSize={24} {...lineBoxMetrics(24, 29)} fontWeight={600} numberOfLines={1}>
				{title}
			</JText>
			{onPress ? <Icon name='arrow-right' /> : null}
		</View>
	)
}
