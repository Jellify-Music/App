type SpringConfig = { mass?: number; damping?: number; stiffness?: number }

const DEFAULT_SPRING = { mass: 4, damping: 120, stiffness: 900 }
const STEP_SECONDS = 0.001
const MAX_FRAME_SECONDS = 1 / 30
const REST_DISTANCE = 0.01
const REST_SPEED = 0.01

type Scheduler = {
	request: (callback: () => void) => number
	cancel: (handle: number) => void
	now: () => number
}

const frames: Scheduler = {
	request: (callback) => requestAnimationFrame(callback),
	cancel: (handle) => cancelAnimationFrame(handle),
	now: () => Date.now(),
}

/**
 * A spring stepped in JS each frame. Unlike a native spring animation, retargeting it keeps its
 * velocity, as Reanimated's `withSpring` does, so it can chase a value that changes every frame,
 * such as a finger position.
 */
export class VelocitySpring {
	private position: number
	private velocity = 0
	private target: number
	private frame: number | undefined
	private lastTime = 0
	private readonly config: Required<SpringConfig>

	constructor(
		initial: number,
		private readonly apply: (value: number) => void,
		config: SpringConfig = {},
		private readonly scheduler: Scheduler = frames,
	) {
		this.position = initial
		this.target = initial
		this.config = { ...DEFAULT_SPRING, ...config }
	}

	get value() {
		return this.position
	}

	/** Moves to `value` without animating. */
	set(value: number) {
		this.stop()
		this.position = value
		this.target = value
		this.velocity = 0
		this.apply(value)
	}

	springTo(target: number) {
		this.target = target
		if (this.frame !== undefined) return
		this.lastTime = this.scheduler.now()
		this.frame = this.scheduler.request(this.step)
	}

	stop() {
		if (this.frame !== undefined) this.scheduler.cancel(this.frame)
		this.frame = undefined
	}

	private step = () => {
		const now = this.scheduler.now()
		const elapsed = Math.min((now - this.lastTime) / 1000, MAX_FRAME_SECONDS)
		this.lastTime = now
		const { mass, damping, stiffness } = this.config
		for (let t = 0; t < elapsed; t += STEP_SECONDS) {
			const h = Math.min(STEP_SECONDS, elapsed - t)
			const acceleration =
				(-stiffness * (this.position - this.target) - damping * this.velocity) / mass
			this.velocity += acceleration * h
			this.position += this.velocity * h
		}
		if (
			Math.abs(this.position - this.target) < REST_DISTANCE &&
			Math.abs(this.velocity) < REST_SPEED
		) {
			this.position = this.target
			this.velocity = 0
			this.frame = undefined
			this.apply(this.position)
			return
		}
		this.apply(this.position)
		this.frame = this.scheduler.request(this.step)
	}
}
