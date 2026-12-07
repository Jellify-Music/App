import { GestureGroup, type GestureMode } from './arbiter'
import type { Gesture } from './types'

export const composeGestures = (mode: GestureMode, gestures: Gesture[]): Gesture => ({
	recognizers: gestures.flatMap((gesture) => gesture.recognizers),
	node: new GestureGroup(
		mode,
		gestures.map((gesture) => gesture.node),
	),
})

const useComposed = (mode: GestureMode, a: Gesture, b: Gesture, c?: Gesture) => {
	'use memo'
	return composeGestures(mode, c ? [a, b, c] : [a, b])
}

/** The first gesture to activate wins; the others are cancelled until it finalizes. */
export const useCompetingGestures = (a: Gesture, b: Gesture, c?: Gesture) =>
	useComposed('competing', a, b, c)

/** All gestures may activate together. */
export const useSimultaneousGestures = (a: Gesture, b: Gesture, c?: Gesture) =>
	useComposed('simultaneous', a, b, c)

/** Earlier gestures take priority; a single tap waits for a higher-priority multi-tap to fail. */
export const useExclusiveGestures = (a: Gesture, b: Gesture, c?: Gesture) =>
	useComposed('exclusive', a, b, c)
