/**
 * Jellify's animations, on top of NitroUI's `view.animate()`. TypeScript only: without a `nitro.json`
 * the native build doesn't see this module, so changes to it ship in OTA updates.
 *
 * - `Animated.View` and `useAnimation` animate a view when its props change, with Framer Motion's prop names
 * - `useAnimationControls` animates a view from event handlers
 * - `Animated.Value` moves several views with one number, such as the position of a drag
 */
export * as Animated from './animated'
export * from './interpolate-color'
export * from './presets'
export type { AnimationStyle } from './style'
export * from './ticker-controller'
export * from './transition'
export {
	useAnimatedStyle,
	useAnimatedValue,
	useAnimatedValueEvent,
	type StyleForValue,
	type ValueListener,
} from './value'
export * from './velocity-spring'
export {
	useAnimation,
	useAnimationControls,
	type AnimationControls,
	type AnimationProps,
} from './view'
