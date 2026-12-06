import type { AnimatedValue, TimingConfig } from '../Global/utils/Animated'

/** The current lyric line as a value shared by every line item, animated together. */
export class LineIndex {
	value = -1
	private items = new Set<AnimatedValue>()
	private targets = new Set<(to: number) => void>()

	register(item: AnimatedValue) {
		this.items.add(item)
		return () => {
			this.items.delete(item)
		}
	}

	subscribe(listener: (to: number) => void) {
		this.targets.add(listener)
		return () => {
			this.targets.delete(listener)
		}
	}

	set(to: number) {
		this.value = to
		this.targets.forEach((listener) => listener(to))
		this.items.forEach((item) => item.set(to))
	}

	spring(to: number) {
		this.value = to
		this.targets.forEach((listener) => listener(to))
		this.items.forEach((item) => item.spring(to))
	}

	timing(to: number, config?: TimingConfig) {
		this.value = to
		this.targets.forEach((listener) => listener(to))
		this.items.forEach((item) => item.timing(to, config))
	}
}
