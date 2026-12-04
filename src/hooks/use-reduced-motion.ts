import { useSyncExternalStore } from 'react'
import { isReducedMotionEnabled, setOnReducedMotionChange } from 'app-reducedmotion'

const subscribers = new Set<() => void>()
let registered = false

const subscribe = (onChange: () => void) => {
	if (!registered) {
		registered = true
		setOnReducedMotionChange(() => subscribers.forEach((notify) => notify()))
	}
	subscribers.add(onChange)
	return () => {
		subscribers.delete(onChange)
	}
}

export const useReducedMotion = () =>
	useSyncExternalStore(subscribe, isReducedMotionEnabled, isReducedMotionEnabled)
