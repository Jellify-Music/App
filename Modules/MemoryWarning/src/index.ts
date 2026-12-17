import { MemoryWarning } from './MemoryWarning.nitro'

const listeners = new Set<() => void>()
let registered = false

export function addMemoryWarningListener(listener: () => void): () => void {
	if (!registered) {
		registered = true
		MemoryWarning.setOnMemoryWarning(() => listeners.forEach((notify) => notify()))
	}
	listeners.add(listener)
	return () => {
		listeners.delete(listener)
	}
}
