import { ReducedMotion } from './ReducedMotion.nitro'

export const isReducedMotionEnabled = () => ReducedMotion.isEnabled()

export const setOnReducedMotionChange = (listener: (enabled: boolean) => void) =>
	ReducedMotion.setOnChange(listener)
