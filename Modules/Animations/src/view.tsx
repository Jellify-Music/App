import {
	useEffect,
	useEffectEvent,
	useImperativeHandle,
	useLayoutEffect,
	useState,
	type Ref,
} from 'react'
import { isReducedMotionEnabled } from 'app-reducedmotion'
import {
	View,
	type Animator,
	type StyleProps,
	type ViewProps,
	type ViewRef,
	type ViewSpec,
} from 'nitro-ui-renderer'
import { applyStyle, isSameStyle, type AnimationStyle } from './style'
import { animate, transitions, type Transition } from './transition'
import { AnimatedStyle } from './value'

/** Animates the view its `ref` is attached to. With reduced motion on, it jumps instead. */
export class AnimationControls {
	view: ViewSpec | null = null
	private animator: Animator | undefined

	constructor(private style: AnimationStyle) {}

	readonly ref = (view: ViewSpec | null) => {
		this.view = view
		if (view) applyStyle(view, this.style)
		else this.stop()
	}

	/** Moves without animating. */
	set(style: AnimationStyle) {
		this.stop()
		this.style = { ...this.style, ...style }
		if (this.view) applyStyle(this.view, this.style)
	}

	animateTo(style: AnimationStyle, transition: Transition = transitions.fade) {
		const next = { ...this.style, ...style }
		if (isSameStyle(next, this.style)) return
		if (!this.view || isReducedMotionEnabled()) {
			this.set(style)
			return
		}
		this.stop()
		this.style = next
		const { view } = this
		this.animator = animate(view, transition, () => applyStyle(view, next))
	}

	private stop() {
		this.animator?.stopAnimation(true)
		this.animator = undefined
	}
}

export const useAnimationControls = (initial: AnimationStyle) =>
	useState(() => new AnimationControls(initial))[0]

export type AnimationProps = {
	/** What the view starts from when it mounts. Without it, the view mounts as `animate`. */
	initial?: AnimationStyle | undefined
	/** What the view looks like; it animates there on mount and whenever this changes. */
	animate: AnimationStyle
	transition?: Transition | undefined
}

function useDeclaredAnimation({
	initial,
	animate: target = {},
	transition,
}: Partial<AnimationProps>) {
	const [controls] = useState(
		() => new AnimationControls(isReducedMotionEnabled() ? target : { ...target, ...initial }),
	)
	const { opacity, translateX, translateY, scale, cornerRadius, background } = target
	const animateToTarget = useEffectEvent(() => controls.animateTo(target, transition))
	useEffect(
		() => animateToTarget(),
		[opacity, translateX, translateY, scale, cornerRadius, background],
	)
	return controls
}

/** A ref that animates its view as {@link AnimatedView} does, for components other than `View`. */
export const useAnimation = (props: AnimationProps) => useDeclaredAnimation(props).ref

type AnimatedViewStyle = StyleProps | AnimatedStyle | undefined

export type AnimatedViewProps = Omit<ViewProps, 'ref' | 'style'> &
	Partial<AnimationProps> & {
		ref?: Ref<ViewRef> | undefined
		/** NitroUI's styles, styles from `useAnimatedStyle`, or an array of both. */
		style?: AnimatedViewStyle | readonly AnimatedViewStyle[]
	}

/**
 * A `View` that animates: between styles with Framer Motion's `initial`, `animate` and `transition`,
 * or following a value with a `style` from `useAnimatedStyle`.
 */
export function AnimatedView({
	ref,
	initial,
	animate,
	transition,
	style,
	...props
}: AnimatedViewProps) {
	const controls = useDeclaredAnimation({ initial, animate, transition })
	const styles = [style].flat() as AnimatedViewStyle[]
	const fixedStyle: StyleProps = Object.assign(
		{},
		...styles.filter((item) => !(item instanceof AnimatedStyle)),
	)

	useImperativeHandle(ref, () => controls.view as ViewRef, [controls])

	useLayoutEffect(() => {
		const { view } = controls
		if (!view) return
		const unbinds = styles.flatMap((item) =>
			item instanceof AnimatedStyle ? [item.bind(view)] : [],
		)
		return () => unbinds.forEach((unbind) => unbind())
	}, [controls, style])

	return <View {...props} style={fixedStyle} ref={controls.ref} />
}
