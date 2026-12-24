import { Animated, fadeInFromAbove } from 'app-animations'
import JText from '../../Global/components/text'
import { lineBoxMetrics } from '../../../theme/tokens'

const titleMetrics = lineBoxMetrics(28, 34)

interface HeadingProps {
	title: string
}

export default function Heading({ title }: HeadingProps): React.JSX.Element {
	return (
		<Animated.View {...fadeInFromAbove} layout={{ justifyContent: 'center', flex: 1 }}>
			<JText
				fontSize={28}
				lineHeight={titleMetrics.lineHeight}
				layout={{ ...titleMetrics.layout, marginBottom: 7 }}
				fontWeight={800}
				textAlign='center'
				testID='library_selection_title'>
				{title}
			</JText>
		</Animated.View>
	)
}
