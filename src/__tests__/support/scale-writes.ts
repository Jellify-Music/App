import type { ViewRef } from 'nitro-ui-renderer'

/** A scale a view was given: right away, or as the target of a spring animation. */
export type ScaleWrite = { x: number; spring?: { duration: number; dampingRatio: number } }

const writesOf = new WeakMap<object, ScaleWrite[]>()

/**
 * Returns a stand-in for `view` that records its `setScale` calls, including those inside an
 * `animateSpring` changes block, and forwards everything to `view`. The `scale` getter returns the
 * applied target (see `setScale` in nitro-ui-renderer's View spec), not the value on screen
 * mid-animation, so a bounce can only be checked by what the view was told to do. The view refs'
 * prototypes are frozen, so the calls are recorded through a proxy handed to the component's ref.
 */
export function recordScaleWrites(view: ViewRef): ViewRef {
	const writes: ScaleWrite[] = []
	let spring: ScaleWrite['spring']
	const proxy = new Proxy(view, {
		get(target, key) {
			if (key === 'setScale')
				return (x: number, y: number, z: number) => {
					writes.push(spring ? { x, spring } : { x })
					target.setScale(x, y, z)
				}
			if (key === 'animateSpring')
				return (duration: number, dampingRatio: number, changes: () => void) =>
					target.animateSpring(duration, dampingRatio, () => {
						const outer = spring
						spring = { duration, dampingRatio }
						try {
							changes()
						} finally {
							spring = outer
						}
					})
			const value = Reflect.get(target, key, target) as unknown
			return typeof value === 'function'
				? (value as (...args: unknown[]) => unknown).bind(target)
				: value
		},
	})
	writesOf.set(proxy, writes)
	return proxy
}

/** The scale writes recorded for a view `recordScaleWrites` returned. */
export const scaleWritesOf = (view: ViewRef): ScaleWrite[] => writesOf.get(view) ?? []

/** A bounce in: the view is shrunk to (about) zero, then springs back to 1 with an overshoot. */
export function bouncedIn(writes: ScaleWrite[]) {
	const shrink = writes.findIndex((write) => !write.spring && write.x < 0.01)
	return (
		shrink >= 0 &&
		writes
			.slice(shrink + 1)
			.some(
				(write) =>
					write.x === 1 && write.spring !== undefined && write.spring.dampingRatio < 1,
			)
	)
}

/** A bounce out: the view springs to (about) zero. */
export const bouncedOut = (writes: ScaleWrite[]) =>
	writes.some((write) => write.spring !== undefined && write.x < 0.01)
