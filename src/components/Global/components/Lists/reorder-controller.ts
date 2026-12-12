import { AnimationCurve, type ListScrollEvent, type ViewSpec } from 'nitro-ui-renderer'
import { springParams } from '../../utils/Animated/easing'
import {
	autoScrollDirection,
	autoScrollOffset,
	clampSlot,
	reorderEvent,
	shiftFor,
	type AutoScrollDirection,
	type ReorderEvent,
} from './reorder-geometry'
import {
	defaultAutoScrollIntervalLength,
	defaultSnapbackDelay,
	defaultSnapbackDuration,
	FINGER_JITTER_THRESHOLD,
	SETTLE_AFTER_DATA_MS,
	SETTLE_FALLBACK_MS,
	springPreset,
} from './reorder-params'

export type ReorderView = Pick<
	ViewSpec,
	| 'animate'
	| 'animateSpring'
	| 'getFrameInWindow'
	| 'opacity'
	| 'setScale'
	| 'setTranslation'
	| 'translation'
>

export type ReorderTimers = Pick<
	typeof globalThis,
	'setTimeout' | 'clearTimeout' | 'setInterval' | 'clearInterval'
>

export type ReorderHost<T> = {
	data: () => readonly T[]
	hoverStyle: () => { opacity: number; scale: number }
	reducedMotion: () => boolean
	showHover: (index: number | null) => void
	scrollToOffset: (offset: number) => void
	onReorder: (event: ReorderEvent<T>) => unknown
	onDragStart?: (info: { index: number; item: T }) => void
	onDragEnd?: (info: { index: number; item: T; toIndex: number; cancelled: boolean }) => void
}

type Row = {
	/** Takes the shift and the opacity. */
	view: ReorderView
	/** Holds the row's own layout position, without the shift. */
	frame: ReorderView
}

type Session = {
	from: number
	slot: number
	height: number
	grabY: number
	startY: number
	hoverTop: number
	containerY: number
	containerHeight: number
	/** How far the rows have really scrolled since the drag began. */
	scrolled: number
	/** Row tops as of the drag start, in the container's coordinates, and heights, each measured once. */
	measured: Map<number, { top: number; height: number }>
	moved: boolean
	phase: 'dragging' | 'snapping' | 'awaiting'
	direction: AutoScrollDirection
	scrollTimer?: ReturnType<typeof setInterval>
	timers: ReturnType<typeof setTimeout>[]
}

const springAnimation = springParams(springPreset)

/**
 * Drag-to-reorder state with react-native-drax 1.1.0's behaviour: rows shift with a spring while a
 * hover copy follows the finger, the list auto-scrolls near its edges, and the hover snaps to the
 * drop slot before `onReorder` reports the move. Like drax's `useSortableList`, slots come from
 * the measured frames of the rows on screen.
 */
export class ReorderController<T> {
	private container?: ReorderView
	private hoverView?: ReorderView
	private rows = new Map<number, Row>()
	private handles = new Map<number, { view: ReorderView; hitSlop: number }>()
	private shifts = new Map<number, number>()
	private shiftAnimations = new Map<
		number,
		{ stopAnimation: (withoutFinishing?: boolean) => void }
	>()
	private session?: Session
	private offset = 0
	private contentLength = 0
	private viewportLength = 0

	private host!: ReorderHost<T>

	constructor(private timers: ReorderTimers = globalThis) {}

	get dragging() {
		return this.session?.phase === 'dragging'
	}

	setHost(host: ReorderHost<T>) {
		this.host = host
	}

	setContainer(view: ReorderView | null) {
		this.container = view ?? undefined
	}

	setHoverView(view: ReorderView | null) {
		this.hoverView = view ?? undefined
		if (view && this.session) {
			const row = this.rows.get(this.session.from)
			if (row) row.view.opacity = 0
		}
		this.applyHover()
	}

	/** `frame` is measured for slots and must not move with the shift; it defaults to `view`. */
	registerRow(index: number, view: ReorderView, frame: ReorderView = view) {
		const row = { view, frame }
		this.rows.set(index, row)
		this.session?.measured.delete(index)
		this.placeRow(index, view)
		return () => {
			if (this.rows.get(index) !== row) return
			this.rows.delete(index)
			this.shifts.delete(index)
			this.session?.measured.delete(index)
		}
	}

	private placeRow(index: number, view: ReorderView) {
		const session = this.session
		if (!session) return
		if (session.phase === 'awaiting') {
			view.setTranslation(0, 0, 0)
			view.opacity = 1
			this.shifts.set(index, 0)
			return
		}
		const shift = shiftFor(index, session.from, session.slot, session.height)
		view.setTranslation(0, shift, 0)
		view.opacity = index === session.from ? 0 : 1
		this.shifts.set(index, shift)
	}

	registerHandle(index: number, view: ReorderView, hitSlop = 0) {
		const handle = { view, hitSlop }
		this.handles.set(index, handle)
		return () => {
			if (this.handles.get(index) === handle) this.handles.delete(index)
		}
	}

	/** Row index of the drag handle under a touch location given in the container's coordinates. */
	handleAt(x: number, y: number) {
		if (!this.container) return undefined
		const origin = this.container.getFrameInWindow()
		const px = origin.x + x
		const py = origin.y + y
		for (const [index, { view, hitSlop }] of this.handles) {
			const frame = view.getFrameInWindow()
			if (
				px >= frame.x - hitSlop &&
				px <= frame.x + frame.width + hitSlop &&
				py >= frame.y - hitSlop &&
				py <= frame.y + frame.height + hitSlop
			)
				return index
		}
		return undefined
	}

	begin(index: number, y: number) {
		if (this.session) this.settle()
		const row = this.rows.get(index)
		const data = this.host.data()
		if (!this.container || !row || index >= data.length) return false
		const { y: rowY, height } = row.frame.getFrameInWindow()
		const container = this.container.getFrameInWindow()
		const rowTop = rowY - container.y
		const session: Session = {
			from: index,
			slot: index,
			height,
			grabY: y - rowTop,
			startY: y,
			hoverTop: rowTop,
			containerY: container.y,
			containerHeight: container.height,
			scrolled: 0,
			measured: new Map(),
			moved: false,
			phase: 'dragging',
			direction: 'none',
			timers: [],
		}
		this.session = session
		session.measured.set(index, { top: rowTop, height })
		this.host.showHover(index)
		this.host.onDragStart?.({ index, item: data[index] as T })
		return true
	}

	update(y: number) {
		const session = this.session
		if (session?.phase !== 'dragging') return
		session.hoverTop = y - session.grabY
		this.applyHover()
		this.evaluate(y)
	}

	end(cancelled: boolean) {
		const session = this.session
		if (session?.phase !== 'dragging') return
		this.stopScroll()
		session.phase = 'snapping'
		const to = session.moved ? session.slot : session.from
		const data = this.host.data()
		this.host.onDragEnd?.({
			index: session.from,
			item: data[session.from] as T,
			toIndex: to,
			cancelled,
		})
		session.timers.push(
			this.timers.setTimeout(() => this.snapHover(this.dropTop(to)), defaultSnapbackDelay),
			this.timers.setTimeout(
				() => this.finish(to),
				defaultSnapbackDelay + defaultSnapbackDuration,
			),
		)
	}

	onScroll(event: ListScrollEvent) {
		this.offset = event.offset
		this.contentLength = event.contentLength
		this.viewportLength = event.viewportLength
		const session = this.session
		if (!session) return
		if (session.phase === 'awaiting') return
		this.measureScroll(session)
		if (session.phase === 'dragging') this.evaluate()
	}

	/** The reported offset can be an estimate, so the scroll comes from the measured row nearest the viewport middle. */
	private measureScroll(session: Session) {
		const middle = session.containerHeight / 2
		let anchor: { frame: ReorderView; top: number; distance: number } | undefined
		for (const [index, { frame }] of this.rows) {
			const measured = session.measured.get(index)
			if (!measured) continue
			const distance = Math.abs(
				measured.top - session.scrolled + measured.height / 2 - middle,
			)
			if (!anchor || distance < anchor.distance)
				anchor = { frame, top: measured.top, distance }
		}
		if (anchor)
			session.scrolled = anchor.top - (anchor.frame.getFrameInWindow().y - session.containerY)
	}

	dataChanged() {
		const session = this.session
		if (!session) return
		if (session.phase !== 'awaiting') return this.settle()
		this.timers.setTimeout(() => this.settle(), SETTLE_AFTER_DATA_MS)
	}

	settle() {
		const session = this.session
		if (!session) return
		this.stopScroll()
		session.timers.forEach((timer) => this.timers.clearTimeout(timer))
		this.session = undefined
		this.shiftAnimations.forEach((animation) => animation.stopAnimation(true))
		this.shiftAnimations.clear()
		this.rows.forEach(({ view }) => {
			view.setTranslation(0, 0, 0)
			view.opacity = 1
		})
		this.shifts.clear()
		this.host.showHover(null)
	}

	dispose() {
		this.stopScroll()
		this.session?.timers.forEach((timer) => this.timers.clearTimeout(timer))
		this.session = undefined
	}

	private finish(to: number) {
		const session = this.session
		if (session?.phase !== 'snapping') return
		if (to === session.from) return this.settle()
		session.phase = 'awaiting'
		const event = reorderEvent(this.host.data(), session.from, to)
		session.timers.push(this.timers.setTimeout(() => this.settle(), SETTLE_FALLBACK_MS))
		this.host.onReorder(event)
	}

	private evaluate(fingerY?: number) {
		const session = this.session
		if (!session) return
		if (!session.moved) {
			if (fingerY === undefined) return
			if (Math.abs(fingerY - session.startY) < FINGER_JITTER_THRESHOLD) return
			session.moved = true
		}
		const center = session.hoverTop + session.height / 2
		const slot = this.slotAt(center) ?? session.slot
		if (slot !== session.slot) {
			session.slot = slot
			this.applyShifts()
		}
		const viewport = this.viewportLength || session.containerHeight
		if (viewport <= 0) return
		const direction = autoScrollDirection(center / viewport)
		session.direction = direction
		if (direction === 'none') this.stopScroll()
		else this.startScroll()
	}

	private applyShifts() {
		const session = this.session
		if (!session) return
		this.rows.forEach(({ view }, index) => {
			const target = shiftFor(index, session.from, session.slot, session.height)
			if ((this.shifts.get(index) ?? 0) === target) return
			this.shifts.set(index, target)
			if (this.host.reducedMotion()) return view.setTranslation(0, target, 0)
			this.shiftAnimations.get(index)?.stopAnimation(true)
			const animation = view.animateSpring(
				springAnimation.duration,
				springAnimation.dampingRatio,
				() => view.setTranslation(0, target, 0),
			)
			this.shiftAnimations.set(index, animation)
			animation.startAnimation()
		})
	}

	private measure(session: Session, index: number, frame: ReorderView) {
		const { y, height } = frame.getFrameInWindow()
		if (height <= 0) return undefined
		const measured = { top: y - session.containerY + session.scrolled, height }
		session.measured.set(index, measured)
		return measured
	}

	/** A row's frame in the container's coordinates, measured on first use. */
	private frameOf(session: Session, index: number) {
		const row = this.rows.get(index)
		if (!row || index >= this.host.data().length) return undefined
		const measured = session.measured.get(index) ?? this.measure(session, index, row.frame)
		return measured && { index, top: measured.top - session.scrolled, height: measured.height }
	}

	/** The unmeasured row on screen whose index is closest to `target`. */
	private nextToMeasure(session: Session, target: number, tried: Set<number>) {
		const count = this.host.data().length
		let best: number | undefined
		for (const index of this.rows.keys()) {
			if (index >= count || session.measured.has(index) || tried.has(index)) continue
			if (best === undefined || Math.abs(index - target) < Math.abs(best - target))
				best = index
		}
		return best
	}

	/**
	 * Slot of the row under `y`, in the container's coordinates. Rows are measured nearest the
	 * finger first, and past the rows on screen it counts rows as tall as the dragged one.
	 */
	private slotAt(y: number) {
		const session = this.session
		if (!session) return undefined
		const count = this.host.data().length
		const tried = new Set<number>()
		for (;;) {
			let nearest:
				{ index: number; top: number; height: number; distance: number } | undefined
			for (const index of this.rows.keys()) {
				const measured = session.measured.get(index)
				if (!measured || index >= count) continue
				const top = measured.top - session.scrolled
				const bottom = top + measured.height
				if (y >= top && y < bottom) return index
				const distance = y < top ? top - y : y - bottom
				if (!nearest || distance < nearest.distance)
					nearest = { index, top, height: measured.height, distance }
			}
			const offset = !nearest
				? 0
				: y < nearest.top
					? -Math.ceil((nearest.top - y) / session.height)
					: Math.floor((y - nearest.top - nearest.height) / session.height) + 1
			const next = this.nextToMeasure(
				session,
				(nearest?.index ?? session.from) + offset,
				tried,
			)
			if (next === undefined) {
				return nearest ? clampSlot(nearest.index + offset, count) : undefined
			}
			if (tried.size === 0) this.measureScroll(session)
			tried.add(next)
			this.frameOf(session, next)
		}
	}

	/** Where the dragged row's top lands in slot `to`, in the container's coordinates. */
	private dropTop(to: number) {
		const session = this.session
		if (!session) return 0
		if (!session.measured.has(to)) this.measureScroll(session)
		const frame = this.frameOf(session, to)
		if (!frame) return session.hoverTop
		return to > session.from ? frame.top + frame.height - session.height : frame.top
	}

	private applyHover() {
		const session = this.session
		const view = this.hoverView
		if (!session || !view) return
		const { opacity, scale } = this.host.hoverStyle()
		view.setTranslation(0, session.hoverTop, 0)
		view.setScale(scale, scale, 1)
		view.opacity = opacity
	}

	private snapHover(top: number) {
		const session = this.session
		const view = this.hoverView
		if (!session || !view) return
		session.hoverTop = top
		view.animate(defaultSnapbackDuration / 1000, AnimationCurve.EaseInOut, () =>
			view.setTranslation(0, top, 0),
		).startAnimation()
	}

	private startScroll() {
		const session = this.session
		if (!session || session.scrollTimer) return
		this.scroll()
		session.scrollTimer = this.timers.setInterval(
			() => this.scroll(),
			defaultAutoScrollIntervalLength,
		)
	}

	private stopScroll() {
		const session = this.session
		if (!session?.scrollTimer) return
		this.timers.clearInterval(session.scrollTimer)
		session.scrollTimer = undefined
	}

	private scroll() {
		const session = this.session
		if (!session) return
		const next = autoScrollOffset(
			session.direction,
			this.offset,
			this.viewportLength,
			this.contentLength,
		)
		if (next !== undefined) this.host.scrollToOffset(next)
	}
}
