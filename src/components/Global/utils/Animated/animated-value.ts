import { useRef, useState } from 'react'
import type { ViewRef, ViewSpec } from 'nitro-ui-renderer'
import { Easing, springParams, type EasingSpec, type SpringConfig } from './easing'

export type Apply = (view: ViewSpec, value: number) => void
/** An {@link Apply} that is also told how many milliseconds the value takes to reach `value`. */
export type Follow = (view: ViewSpec, value: number, settlesInMs: number) => void

export const applyTranslateX: Apply = (view, value) =>
	view.setTranslation(value, view.translation.y, 0)
export const applyTranslateY: Apply = (view, value) =>
	view.setTranslation(view.translation.x, value, 0)
export const applyScale: Apply = (view, value) => view.setScale(value, value, 1)
export const applyOpacity: Apply = (view, value) => {
	view.opacity = value
}
export const applyBackground =
	(map: (value: number) => number): Apply =>
	(view, value) =>
		view.setBackgroundColor(map(value))

export type TimingConfig = { duration?: number; easing?: EasingSpec }

const DEFAULT_TIMING_MS = 300

type Binding = { view: ViewSpec; apply: Follow; follows: boolean }

/** A number mirrored onto native views like a shared value; `value` is the target after a call. */
export class AnimatedValue {
	private bindings = new Set<Binding>()
	private listeners = new Set<(value: number) => void>()
	private animators: { stopAnimation: (withoutFinishing?: boolean) => void }[] = []
	private timer: ReturnType<typeof setTimeout> | undefined
	private token = 0

	constructor(public value: number) {}

	bind(view: ViewSpec, apply: Apply) {
		return this.add({ view, apply, follows: false })
	}

	/** Binds an `apply` that animates the view itself; animations call it once with their target and duration. */
	follow(view: ViewSpec, apply: Follow) {
		return this.add({ view, apply, follows: true })
	}

	private add(binding: Binding) {
		const { view, apply } = binding
		this.bindings.add(binding)
		apply(view, this.value, 0)
		return () => {
			this.bindings.delete(binding)
		}
	}

	subscribe(listener: (value: number) => void) {
		this.listeners.add(listener)
		return () => {
			this.listeners.delete(listener)
		}
	}

	set(value: number) {
		this.cancel()
		const changed = value !== this.value
		this.value = value
		this.bindings.forEach(({ view, apply }) => apply(view, value, 0))
		if (changed) this.listeners.forEach((listener) => listener(value))
	}

	timing(to: number, { duration = DEFAULT_TIMING_MS, easing = Easing.inOut(Easing.quad) } = {}) {
		this.cancel()
		this.value = to
		this.run(duration, easing, to)
		return duration
	}

	spring(to: number, config?: SpringConfig) {
		this.cancel()
		this.value = to
		const { duration, dampingRatio } = springParams(config)
		this.run(duration * 1000, { kind: 'spring', dampingRatio }, to)
		return duration * 1000
	}

	/** Spring with an explicit duration in seconds and damping ratio; returns the duration in ms. */
	springFor(to: number, durationSeconds: number, dampingRatio: number) {
		this.cancel()
		this.value = to
		this.run(durationSeconds * 1000, { kind: 'spring', dampingRatio }, to)
		return durationSeconds * 1000
	}

	/** Alternates between `from` and `to` (or restarts at `from` when `reverse` is false). */
	repeat(
		from: number,
		to: number,
		{
			duration = DEFAULT_TIMING_MS,
			easing = Easing.inOut(Easing.quad),
			reverse = true,
			times = -1,
		} = {},
	) {
		this.cancel()
		const token = this.token
		let remaining = times
		let target = to
		const step = () => {
			if (token !== this.token || remaining === 0) return
			remaining -= 1
			this.value = target
			this.run(duration, easing, target)
			target = reverse ? (target === to ? from : to) : to
			this.timer = setTimeout(() => {
				if (!reverse) this.bindings.forEach(({ view, apply }) => apply(view, from, 0))
				step()
			}, duration)
		}
		this.value = from
		this.bindings.forEach(({ view, apply }) => apply(view, from, 0))
		step()
		return () => {
			if (token === this.token) this.cancel()
		}
	}

	cancel() {
		this.token += 1
		if (this.timer !== undefined) clearTimeout(this.timer)
		this.timer = undefined
		this.animators.forEach((animator) => animator.stopAnimation(true))
		this.animators = []
	}

	private run(durationMs: number, easing: EasingSpec, to: number) {
		for (const { view, apply, follows } of this.bindings) {
			if (follows) {
				apply(view, to, durationMs)
				continue
			}
			const changes = () => apply(view, to, durationMs)
			const seconds = durationMs / 1000
			const animator =
				easing.kind === 'spring'
					? view.animateSpring(seconds, easing.dampingRatio, changes)
					: easing.kind === 'bezier'
						? view.animateCurve(seconds, ...easing.points, changes)
						: view.animate(seconds, easing.curve, changes)
			animator.startAnimation()
			this.animators.push(animator)
		}
	}
}

export const useAnimatedValue = (initial: number) => useState(() => new AnimatedValue(initial))[0]

function useConnectedRef(connect: (view: ViewRef) => () => void) {
	const disconnect = useRef<(() => void) | undefined>(undefined)
	return (view: ViewRef | null) => {
		disconnect.current?.()
		disconnect.current = view ? connect(view) : undefined
	}
}

export const useBoundRef = (value: AnimatedValue, apply: Apply) =>
	useConnectedRef((view) => value.bind(view, apply))

export const useFollowingRef = (value: AnimatedValue, apply: Follow) =>
	useConnectedRef((view) => value.follow(view, apply))
