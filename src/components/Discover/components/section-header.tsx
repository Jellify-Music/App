import { View } from 'nitro-ui-renderer'
import Icon from '../../Global/components/icon'
import JText from '../../Global/components/text'
import { usePressable } from '../../../theme/pressable'
import { lineBoxMetrics, spaceTokens } from '../../../theme/tokens'

const TITLE_FONT_SIZE = 24
const TITLE_LINE_HEIGHT = 29

interface DiscoverSectionHeaderProps {
	title: string
	onPress: () => void
	numberOfLines?: number
}

export default function DiscoverSectionHeader({
	title,
	onPress,
	numberOfLines,
}: DiscoverSectionHeaderProps): React.JSX.Element {
	const press = usePressable({ onPress, opacity: 0.6 })

	return (
		<View
			gestureRecognizers={press}
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				marginHorizontal: spaceTokens['2'],
			}}>
			<JText
				fontSize={TITLE_FONT_SIZE}
				{...lineBoxMetrics(TITLE_FONT_SIZE, TITLE_LINE_HEIGHT)}
				fontWeight={600}
				numberOfLines={numberOfLines}>
				{title}
			</JText>
			<Icon name='arrow-right' />
		</View>
	)
}
