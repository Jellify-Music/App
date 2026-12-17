import { AnimationCurve, type ViewSpec } from 'nitro-ui-renderer'
import { BOUNCE_DAMPING_RATIO, springParams } from './easing'

const FADE_SECONDS = 0.3
const BOUNCE_SECONDS = 1
const FADE_IN_OFFSET = 25

export const fadeIn = (view: ViewSpec, seconds = FADE_SECONDS) => {
	view.opacity = 0
	view.animate(seconds, AnimationCurve.EaseIn, () => {
		view.opacity = 1
	}).startAnimation()
}

export const fadeInDown = (view: ViewSpec, seconds = FADE_SECONDS) => {
	view.opacity = 0
	view.setTranslation(view.translation.x, FADE_IN_OFFSET, 0)
	view.animate(seconds, AnimationCurve.EaseIn, () => {
		view.opacity = 1
		view.setTranslation(view.translation.x, 0, 0)
	}).startAnimation()
}

export const fadeInUp = (view: ViewSpec, seconds = FADE_SECONDS) => {
	view.opacity = 0
	view.setTranslation(view.translation.x, -FADE_IN_OFFSET, 0)
	view.animate(seconds, AnimationCurve.EaseInOut, () => {
		view.opacity = 1
		view.setTranslation(view.translation.x, 0, 0)
	}).startAnimation()
}

export const fadeOut = (view: ViewSpec, seconds = FADE_SECONDS) => {
	view.animate(seconds, AnimationCurve.EaseOut, () => {
		view.opacity = 0
	}).startAnimation()
}

export const bounceIn = (view: ViewSpec, seconds = BOUNCE_SECONDS) => {
	view.setScale(0, 0, 1)
	view.animateSpring(seconds, BOUNCE_DAMPING_RATIO, () => view.setScale(1, 1, 1)).startAnimation()
}

export const bounceOut = (view: ViewSpec, seconds = BOUNCE_SECONDS) => {
	view.animateSpring(seconds, BOUNCE_DAMPING_RATIO, () => view.setScale(0, 0, 1)).startAnimation()
}

export const springTransition = (view: ViewSpec, changes: () => void) => {
	const { duration, dampingRatio } = springParams()
	view.animateSpring(duration, dampingRatio, changes).startAnimation()
}
