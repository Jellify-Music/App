import { View } from 'nitro-ui-renderer'
import Icon from '../../Global/components/icon'
import JText from '../../Global/components/text'
import { usePressable } from '../../../theme/pressable'
import { lineBoxMetrics } from '../../../theme/tokens'

const TITLE_FONT_SIZE = 24
const TITLE_LINE_HEIGHT = 29

interface HomeSectionHeaderProps {
	title: string
	/** Without it the header is a plain title, with no arrow. */
	onPress?: (() => void) | undefined
	numberOfLines?: number
}

export default function HomeSectionHeader({
	title,
	onPress,
	numberOfLines,
}: HomeSectionHeaderProps): React.JSX.Element {
	const press = usePressable(onPress ? { onPress, opacity: 0.6 } : {})

	return (
		<View
			gestureRecognizers={press}
			layout={{
				flexDirection: 'row',
				alignItems: 'center',
				marginHorizontal: 7,
			}}>
			<JText
				fontSize={TITLE_FONT_SIZE}
				{...lineBoxMetrics(TITLE_FONT_SIZE, TITLE_LINE_HEIGHT)}
				fontWeight={600}
				numberOfLines={numberOfLines}>
				{title}
			</JText>
			{onPress ? <Icon name='arrow-right' /> : null}
		</View>
	)
}
