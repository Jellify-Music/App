import { AnimationCurve } from 'nitro-ui-renderer'

export type EasingSpec =
	| { kind: 'curve'; curve: AnimationCurve }
	| { kind: 'spring'; dampingRatio: number }
	| { kind: 'bezier'; points: [number, number, number, number] }

type EasingBase = { kind: 'base' }

const base: EasingBase = { kind: 'base' }

export const BOUNCE_DAMPING_RATIO = 0.4

/** Reanimated-style presets mapped to native curves; quad, cubic and ease share the wrapper's curve. */
export const Easing = {
	linear: { kind: 'curve', curve: AnimationCurve.Linear } as EasingSpec,
	quad: base,
	cubic: base,
	ease: base,
	in: (_: EasingBase): EasingSpec => ({ kind: 'curve', curve: AnimationCurve.EaseIn }),
	out: (_: EasingBase): EasingSpec => ({ kind: 'curve', curve: AnimationCurve.EaseOut }),
	inOut: (_: EasingBase): EasingSpec => ({ kind: 'curve', curve: AnimationCurve.EaseInOut }),
	bounce: { kind: 'spring', dampingRatio: BOUNCE_DAMPING_RATIO } as EasingSpec,
	bezier: (x1: number, y1: number, x2: number, y2: number): EasingSpec => ({
		kind: 'bezier',
		points: [x1, y1, x2, y2],
	}),
}

export type SpringConfig = { mass?: number; damping?: number; stiffness?: number }

const DEFAULT_SPRING = { mass: 4, damping: 120, stiffness: 900 }
const SETTLE_THRESHOLD = 0.0025
const SETTLE_STEP_SECONDS = 0.001
const MAX_SPRING_SECONDS = 10

const settleSeconds = (mass: number, damping: number, stiffness: number) => {
	const omega = Math.sqrt(stiffness / mass)
	const zeta = damping / (2 * Math.sqrt(stiffness * mass))
	const omegaD = omega * Math.sqrt(Math.max(1 - zeta * zeta, 0))
	const displacement = (t: number) =>
		zeta < 1
			? Math.exp(-zeta * omega * t) *
				(Math.cos(omegaD * t) + ((zeta * omega) / omegaD) * Math.sin(omegaD * t))
			: (1 + omega * t) * Math.exp(-omega * t)
	let settled = 0
	for (let t = 0; t < MAX_SPRING_SECONDS; t += SETTLE_STEP_SECONDS)
		if (Math.abs(displacement(t)) > SETTLE_THRESHOLD) settled = t
	return settled
}

export const springParams = (config: SpringConfig = {}) => {
	const { mass, damping, stiffness } = { ...DEFAULT_SPRING, ...config }
	return {
		dampingRatio: damping / (2 * Math.sqrt(stiffness * mass)),
		duration: settleSeconds(mass, damping, stiffness),
	}
}
