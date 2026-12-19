import { View, type ViewSpec } from 'nitro-ui-renderer'
import { fadeIn } from './layout'
import { useReducedMotion } from '../../../../hooks/use-reduced-motion'

interface AnimatedRowProps {
	children: React.ReactNode
	testID?: string
}

export default function AnimatedRow({ children, testID }: AnimatedRowProps) {
	const reducedMotion = useReducedMotion()

	const enter = (view: ViewSpec | null) => {
		if (view && !reducedMotion) fadeIn(view)
	}

	return (
		<View testID={testID} ref={enter}>
			{children}
		</View>
	)
}
