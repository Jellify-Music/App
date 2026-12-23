import { useEffect, type ReactNode } from 'react'
import { View, type ViewProps } from 'nitro-ui-renderer'
import { useReducedMotion } from '../../hooks/use-reduced-motion'
import { applyOpacity, Easing, useAnimatedValue, useBoundRef } from '../Global/utils/Animated'

const FADE_MS = 300

// Upstream's exiting FadeOut is not ported: NitroUI has no exit transitions (margelo/nitro-ui#1047)
export default function FadeInView({
	layout,
	children,
}: {
	layout?: ViewProps['layout']
	children: ReactNode
}) {
	const reducedMotion = useReducedMotion()
	const opacity = useAnimatedValue(reducedMotion ? 1 : 0)
	const fade = useBoundRef(opacity, applyOpacity)

	useEffect(() => {
		if (reducedMotion) return
		opacity.timing(1, { duration: FADE_MS, easing: Easing.in(Easing.ease) })
		return () => opacity.cancel()
	}, [opacity, reducedMotion])

	return (
		<View ref={fade} layout={layout}>
			{children}
		</View>
	)
}
