import type { AnimationProps } from './view'
import { transitions } from './transition'

const OFFSET = 25

/** Entrances to spread onto an `Animated.View`: `<Animated.View {...fadeIn}>`. */
export const fadeIn = {
	initial: { opacity: 0 },
	animate: { opacity: 1 },
	transition: transitions.fade,
} satisfies AnimationProps

export const fadeInFromBelow = {
	initial: { opacity: 0, translateY: OFFSET },
	animate: { opacity: 1, translateY: 0 },
	transition: transitions.fade,
} satisfies AnimationProps

export const fadeInFromAbove = {
	initial: { opacity: 0, translateY: -OFFSET },
	animate: { opacity: 1, translateY: 0 },
	transition: transitions.ease,
} satisfies AnimationProps
