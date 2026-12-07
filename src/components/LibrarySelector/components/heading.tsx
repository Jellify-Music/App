import { View, type ViewSpec } from 'nitro-ui-renderer'
import JText from '../../Global/components/text'
import { fadeInUp } from '../../Global/utils/Animated'
import { useReducedMotion } from '../../../hooks/use-reduced-motion'
import { lineBoxMetrics, spaceTokens } from '../../../theme/tokens'

const titleMetrics = lineBoxMetrics(28, 34)

interface HeadingProps {
	title: string
}

// Upstream's exiting FadeOut is not ported: NitroUI has no exit transitions (margelo/nitro-ui#1047)
export default function Heading({ title }: HeadingProps): React.JSX.Element {
	const reducedMotion = useReducedMotion()

	const enter = (view: ViewSpec | null) => {
		if (view && !reducedMotion) fadeInUp(view)
	}

	return (
		<View ref={enter} layout={{ justifyContent: 'center', flex: 1 }}>
			<JText
				fontSize={28}
				lineHeight={titleMetrics.lineHeight}
				layout={{ ...titleMetrics.layout, marginBottom: spaceTokens['2'] }}
				fontWeight={800}
				textAlign='center'
				testID='library_selection_title'>
				{title}
			</JText>
		</View>
	)
}
