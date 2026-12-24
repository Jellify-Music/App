import { useEffect, useEffectEvent, useState } from 'react'
import type { Animator, ViewSpec } from 'nitro-ui-renderer'
import { applyStyle, type AnimationStyle } from './style'
import { animate, transitions, type Transition } from './transition'

/** The style for a value. `view` is there for styles that depend on its size, with `view.getFrame()`. */
export type StyleForValue = (value: number, view: ViewSpec) => AnimationStyle
/** `seconds` is how long the views take to reach `value`: 0 for a jump. */
export type ValueListener = (value: number, seconds: number) => void

/** A number shown on any number of views, which move together. While animating, `value` is the target. */
export class AnimatedValue {
	private bindings = new Set<{ view: ViewSpec; style: StyleForValue }>()
	private listeners = new Set<ValueListener>()
	private animator: Animator | undefined

	constructor(public value: number) {}

	/** Moves without animating. */
	set(value: number) {
		this.stop()
		const changed = value !== this.value
		this.value = value
		this.apply()
		if (changed) this.listeners.forEach((listener) => listener(value, 0))
	}

	animateTo(value: number, transition: Transition = transitions.ease) {
		this.stop()
		this.value = value
		const [first] = this.bindings
		if (first) this.animator = animate(first.view, transition, () => this.apply())
		this.listeners.forEach((listener) => listener(value, transition.duration))
	}

	stop() {
		this.animator?.stopAnimation(true)
		this.animator = undefined
	}

	bind(view: ViewSpec, style: StyleForValue) {
		const binding = { view, style }
		this.bindings.add(binding)
		applyStyle(view, style(this.value, view))
		return () => {
			this.bindings.delete(binding)
		}
	}

	onChange(listener: ValueListener) {
		this.listeners.add(listener)
		return () => {
			this.listeners.delete(listener)
		}
	}

	private apply() {
		this.bindings.forEach(({ view, style }) => applyStyle(view, style(this.value, view)))
	}
}

export const useAnimatedValue = (initial: number) => useState(() => new AnimatedValue(initial))[0]

/** A style that follows an {@link AnimatedValue}. Only `Animated.View` can show it. */
export class AnimatedStyle {
	constructor(
		private readonly value: AnimatedValue,
		private readonly style: StyleForValue,
	) {}

	bind(view: ViewSpec) {
		return this.value.bind(view, this.style)
	}
}

/** A style for `Animated.View` that follows `value`. */
export function useAnimatedStyle(value: AnimatedValue, style: StyleForValue) {
	// Without this the React Compiler skips a hook that calls no hooks, and every render would rebind
	'use memo'
	return new AnimatedStyle(value, style)
}

export function useAnimatedValueEvent(value: AnimatedValue, listener: ValueListener) {
	const onChange = useEffectEvent(listener)
	useEffect(() => value.onChange((to, seconds) => onChange(to, seconds)), [value])
}
