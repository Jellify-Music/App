import { AnimationCurve, type Animator, type ViewSpec } from 'nitro-ui-renderer'

/** How an animation runs; `duration` is in seconds. */
export type Transition =
	| { duration: number; curve?: AnimationCurve }
	| { duration: number; dampingRatio: number }
	| { duration: number; bezier: readonly [number, number, number, number] }

export const transitions = {
	ease: { duration: 0.3, curve: AnimationCurve.EaseInOut },
	fade: { duration: 0.3, curve: AnimationCurve.EaseIn },
	/** Settles without overshooting. */
	spring: { duration: 0.547, dampingRatio: 1 },
	quick: { duration: 0.23, dampingRatio: 0.7 },
	bouncy: { duration: 0.586, dampingRatio: 0.5 },
} satisfies Record<string, Transition>

/** Animates the view properties `changes` sets. They can belong to several views. */
export function animate(view: ViewSpec, transition: Transition, changes: () => void): Animator {
	const { duration } = transition
	const animator =
		'dampingRatio' in transition
			? view.animateSpring(duration, transition.dampingRatio, changes)
			: 'bezier' in transition
				? view.animateCurve(duration, ...transition.bezier, changes)
				: view.animate(duration, transition.curve ?? AnimationCurve.EaseInOut, changes)
	animator.startAnimation()
	return animator
}
