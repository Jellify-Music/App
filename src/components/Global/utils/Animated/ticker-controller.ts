import { AnimatedValue } from './animated-value'
import { Easing } from './easing'

export type TickerAnimationType = 'auto' | 'scroll' | 'bounce'

export interface TickerOptions {
	marqueeDelay: number
	duration?: number | undefined
	loop: boolean
	bounce: boolean
	scroll: boolean
	marqueeOnMount: boolean
	repeatSpacer: number
	animationType: TickerAnimationType
	bounceSpeed: number
	scrollSpeed: number
	bounceDelay: number
	shouldAnimateTreshold: number
	disabled: boolean
	onMarqueeComplete?: (() => void) | undefined
	onScrollStart?: (() => void) | undefined
}

export const TICKER_DEFAULTS = {
	loop: true,
	bounce: true,
	scroll: true,
	marqueeOnMount: true,
	marqueeDelay: 0,
	repeatSpacer: 50,
	animationType: 'auto',
	bounceSpeed: 50,
	scrollSpeed: 150,
	bounceDelay: 0,
	shouldAnimateTreshold: 0,
	disabled: false,
} as const

export interface TickerState {
	animating: boolean
	contentFits: boolean
	shouldBounce: boolean
	isScrolling: boolean
}

export interface TickerHost {
	measure: () => { containerWidth: number; textWidth: number } | undefined
	onState: (state: TickerState) => void
}

const BOUNCE_PADDING = 10
const START_DELAY = 100
const METRICS_SETTLE_DELAY = 100
const MAX_EMPTY_MEASUREMENTS = 10
const FITS_TOLERANCE = 1
const BOUNCE_DISTANCE_DIVISOR = 8
const FALLBACK_SCROLL_END_DELAY = 3000
const EASING = Easing.in(Easing.ease)

/** State machine of react-native-text-ticker 1.16.0, driving `value` as the text's translateX. */
export class TickerController {
	state: TickerState = {
		animating: false,
		contentFits: true,
		shouldBounce: false,
		isScrolling: false,
	}
	distance = 0
	textWidth = 0
	containerWidth = 0
	private timer: ReturnType<typeof setTimeout> | undefined
	private runToken = 0
	private metricsToken = 0
	private hasFinishedFirstLoop = false
	private disposed = false

	constructor(
		readonly value: AnimatedValue,
		private readonly host: TickerHost,
		public options: TickerOptions,
	) {}

	mount() {
		this.invalidateMetrics()
		if (!this.options.disabled && this.options.marqueeOnMount) this.startAnimation()
	}

	update(previous: TickerOptions) {
		const { disabled, marqueeOnMount } = this.options
		if (disabled === previous.disabled) return
		if (!disabled && marqueeOnMount) this.startAnimation()
		else if (disabled) {
			this.metricsToken += 1
			this.stopAnimation()
			this.clearTimer()
		}
	}

	childrenChanged() {
		this.resetScroll()
	}

	dispose() {
		this.disposed = true
		this.metricsToken += 1
		this.stopAnimation()
		this.clearTimer()
	}

	scrollBegin() {
		this.setState({ isScrolling: true })
		this.value.set(0)
	}

	scrollEnd() {
		const { marqueeDelay } = this.options
		this.setTimer(
			() => {
				this.setState({ isScrolling: false })
				this.value.set(0)
				void this.start()
			},
			marqueeDelay >= 0 ? marqueeDelay : FALLBACK_SCROLL_END_DELAY,
		)
	}

	scrollTo(offset: number) {
		this.value.set(Math.max(-this.distance, Math.min(0, offset)))
	}

	private resetScroll() {
		this.scrollBegin()
		this.scrollEnd()
	}

	private startAnimation() {
		if (this.state.animating) return
		void this.start()
	}

	private async start() {
		this.setState({ animating: true })
		this.setTimer(async () => {
			await this.calculateMetrics()
			await new Promise((resolve) => setTimeout(resolve, METRICS_SETTLE_DELAY))
			if (this.disposed || this.state.contentFits) return
			this.options.onScrollStart?.()
			const { animationType, bounce } = this.options
			if (animationType === 'auto') {
				if (this.state.shouldBounce && bounce) this.animateBounce()
				else this.animateScroll()
			} else if (animationType === 'bounce') this.animateBounce()
			else this.animateScroll()
		}, START_DELAY)
	}

	private stopAnimation() {
		this.runToken += 1
		this.value.set(0)
		this.setState({ animating: false, shouldBounce: false })
	}

	private async calculateMetrics(attempt = 0): Promise<void> {
		const token = ++this.metricsToken
		const measured = this.host.measure()
		if (token !== this.metricsToken || this.disposed) return
		if (measured === undefined || measured.containerWidth <= 0) {
			if (attempt < MAX_EMPTY_MEASUREMENTS) {
				await new Promise((resolve) => setTimeout(resolve, START_DELAY))
				return this.calculateMetrics(attempt + 1)
			}
			return
		}
		this.containerWidth = measured.containerWidth
		this.textWidth = measured.textWidth
		this.distance =
			measured.textWidth - measured.containerWidth + this.options.shouldAnimateTreshold
		const contentFits = this.distance <= FITS_TOLERANCE
		if (contentFits) this.value.set(0)
		this.setState({
			contentFits,
			shouldBounce: this.distance < this.containerWidth / BOUNCE_DISTANCE_DIVISOR,
		})
	}

	invalidateMetrics() {
		this.distance = 0
		this.setState({ contentFits: true })
	}

	private animateScroll() {
		const token = ++this.runToken
		const { marqueeDelay } = this.options
		this.setTimer(async () => {
			const { duration, scrollSpeed, repeatSpacer, loop, onMarqueeComplete } = this.options
			const scrollToValue = -this.textWidth - repeatSpacer
			if (Number.isNaN(scrollToValue)) {
				void this.start()
				return
			}
			const finished = await this.run(
				token,
				scrollToValue,
				duration || this.textWidth * scrollSpeed,
			)
			if (!finished) return
			onMarqueeComplete?.()
			if (loop) {
				this.value.set(0)
				this.animateScroll()
			}
		}, marqueeDelay)
	}

	private animateBounce() {
		const token = ++this.runToken
		const { marqueeDelay, bounceDelay } = this.options
		const delay = this.hasFinishedFirstLoop ? (bounceDelay > 0 ? bounceDelay : 0) : marqueeDelay
		this.setTimer(async () => {
			const { duration, bounceSpeed, loop } = this.options
			const length = duration || this.distance * bounceSpeed
			const out = await this.run(token, -this.distance - BOUNCE_PADDING, length)
			if (out) {
				if (bounceDelay > 0)
					await new Promise((resolve) => setTimeout(resolve, bounceDelay))
				if (token !== this.runToken) return
				const back = await this.run(token, BOUNCE_PADDING, length)
				if (back) this.hasFinishedFirstLoop = true
			}
			if (token !== this.runToken) return
			if (loop) this.animateBounce()
		}, delay)
	}

	private run(token: number, to: number, durationMs: number) {
		return new Promise<boolean>((resolve) => {
			if (token !== this.runToken || this.disposed) return resolve(false)
			const ms = this.value.timing(to, { duration: durationMs, easing: EASING })
			setTimeout(() => resolve(token === this.runToken && !this.disposed), ms)
		})
	}

	private setState(partial: Partial<TickerState>) {
		this.state = { ...this.state, ...partial }
		this.host.onState(this.state)
	}

	private clearTimer() {
		if (this.timer !== undefined) clearTimeout(this.timer)
		this.timer = undefined
	}

	private setTimer(fn: () => void, time: number) {
		this.clearTimer()
		this.timer = setTimeout(fn, time)
	}
}
