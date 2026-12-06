import { View, type ViewSpec } from 'nitro-ui-renderer'
import JText from '../../Global/components/text'
import { fadeInUp } from '../../Global/utils/Animated'
import { useReducedMotion } from '../../../hooks/use-reduced-motion'
import { spaceTokens } from '../../../theme/tokens'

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
				lineHeight={34}
				fontWeight={800}
				textAlign='center'
				layout={{ marginBottom: spaceTokens['2'] }}
				testID='library_selection_title'>
				{title}
			</JText>
		</View>
	)
}
