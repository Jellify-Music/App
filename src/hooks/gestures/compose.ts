// eslint-disable-next-line no-restricted-imports -- variadic deps; the compiler rejects them and a new GestureGroup per render would re-parent the leaves
import { useMemo } from 'react'
import { GestureGroup, type GestureMode } from './arbiter'
import type { Gesture } from './types'

export const composeGestures = (mode: GestureMode, gestures: Gesture[]): Gesture => ({
	recognizers: gestures.flatMap((gesture) => gesture.recognizers),
	node: new GestureGroup(
		mode,
		gestures.map((gesture) => gesture.node),
	),
})

const useComposed = (mode: GestureMode, gestures: Gesture[]) =>
	useMemo(() => composeGestures(mode, gestures), gestures)

/** The first gesture to activate wins; the others are cancelled until it finalizes. */
export const useCompetingGestures = (...gestures: Gesture[]) => useComposed('competing', gestures)

/** All gestures may activate together. */
export const useSimultaneousGestures = (...gestures: Gesture[]) =>
	useComposed('simultaneous', gestures)

/** Earlier gestures take priority; a single tap waits for a higher-priority multi-tap to fail. */
export const useExclusiveGestures = (...gestures: Gesture[]) => useComposed('exclusive', gestures)
