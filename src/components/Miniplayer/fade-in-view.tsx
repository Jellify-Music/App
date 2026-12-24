import { useEffect, type ReactNode } from 'react'
import { View, type ViewProps } from 'nitro-ui-renderer'
import { useReducedMotion } from '../../hooks/use-reduced-motion'
import { applyOpacity, Easing, useAnimatedValue, useBoundRef } from '../Global/utils/Animated'

const FADE_MS = 300

// Upstream's exiting FadeOut is not ported: NitroUI has no exit transitions (margelo/nitro-ui#1047)
export default function FadeInView({
	layout,
	visible = true,
	children,
}: {
	layout?: ViewProps['layout']
	/** The fade waits until this is true. */
	visible?: boolean
	children: ReactNode
}) {
	const reducedMotion = useReducedMotion()
	const opacity = useAnimatedValue(reducedMotion && visible ? 1 : 0)
	const fade = useBoundRef(opacity, applyOpacity)

	useEffect(() => {
		if (!visible) return
		if (reducedMotion) {
			opacity.set(1)
			return
		}
		opacity.timing(1, { duration: FADE_MS, easing: Easing.in(Easing.ease) })
		return () => opacity.cancel()
	}, [opacity, reducedMotion, visible])

	return (
		<View ref={fade} layout={layout}>
			{children}
		</View>
	)
}
