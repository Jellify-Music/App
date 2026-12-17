import { View, type ViewRef } from 'nitro-ui-renderer'
import jsxRuntime from 'react/jsx-runtime'

type Jsx = (...args: unknown[]) => unknown
type Runtime = Record<'jsx' | 'jsxs', Jsx>
type Recognizer = object
type Props = { gestureRecognizers?: readonly Recognizer[]; ref?: unknown }
type NativeView = Pick<ViewRef, 'getFrameInWindow' | 'layoutNodePtr'> & {
	parent?: NativeView
	clipsToBounds?: boolean
}

const runtime = jsxRuntime as unknown as Runtime
const targets = new Map<Recognizer, ViewRef>()
let installed: Runtime | undefined
let wrapped: Runtime | undefined

function recordingRef(recognizer: Recognizer, own: unknown) {
	return (view: ViewRef | null) => {
		if (view) targets.set(recognizer, view)
		else targets.delete(recognizer)
		if (typeof own === 'function') return own(view)
		if (own && typeof own === 'object') (own as { current: unknown }).current = view
	}
}

function withRecordingRef(args: unknown[]) {
	const props = args[1] as Props | undefined
	const recognizer = props?.gestureRecognizers?.[0]
	if (args[0] !== View || !recognizer) return args
	return [args[0], { ...props, ref: recordingRef(recognizer, props.ref) }, ...args.slice(2)]
}

/** Records every mounted `View` with gesture recognizers, keyed by its first recognizer. */
export function recordTouchTargets() {
	if (installed) return
	wrapped = { jsx: runtime.jsx, jsxs: runtime.jsxs }
	installed = {
		jsx: (...args) => wrapped!.jsx(...withRecordingRef(args)),
		jsxs: (...args) => wrapped!.jsxs(...withRecordingRef(args)),
	}
	runtime.jsx = installed.jsx
	runtime.jsxs = installed.jsxs
}

export function stopRecordingTouchTargets() {
	if (!installed || !wrapped) return
	if (runtime.jsx === installed.jsx) runtime.jsx = wrapped.jsx
	if (runtime.jsxs === installed.jsxs) runtime.jsxs = wrapped.jsxs
	installed = undefined
	wrapped = undefined
	targets.clear()
}

/** The mounted view carrying this recognizer. */
export function touchTargetOf(recognizer: Recognizer) {
	return targets.get(recognizer)
}

/** Every recorded recognizer whose view is mounted. */
export function touchTargetRecognizers() {
	return [...targets.keys()]
}

function contains(view: NativeView, x: number, y: number) {
	const frame = view.getFrameInWindow()
	return x >= frame.x && x < frame.x + frame.width && y >= frame.y && y < frame.y + frame.height
}

function reaches(view: NativeView, x: number, y: number) {
	for (let node: NativeView | undefined = view; node; node = node.parent) {
		if (!contains(node, x, y)) return false
	}
	return true
}

function isAncestor(ancestor: NativeView, view: NativeView) {
	for (let node = view.parent; node; node = node.parent) {
		if (node.layoutNodePtr === ancestor.layoutNodePtr) return true
	}
	return false
}

/**
 * The innermost recorded views inside `container` that a touch at this window point reaches.
 * Android and UIKit hand a touch only to views that contain it and whose ancestors all contain it too.
 */
export function touchTargetsAt(container: NativeView, x: number, y: number): ViewRef[] {
	const reached = [...targets.values()].filter(
		(view) => isAncestor(container, view) && reaches(view, x, y),
	)
	return reached.filter((view) => !reached.some((other) => isAncestor(view, other)))
}

type Box = { left: number; top: number; right: number; bottom: number }

function boxOf(view: NativeView): Box {
	const { x, y, width, height } = view.getFrameInWindow()
	return { left: x, top: y, right: x + width, bottom: y + height }
}

/**
 * How far each side of a recorded touch target lies outside the area it can be touched in: the screen and
 * every ancestor that clips its content. Views that do not clip pass a touch on to children outside their frame.
 */
export function deadTouchBands(screen: Box) {
	const dead: {
		view: ViewRef
		frame: Box
		left: number
		top: number
		right: number
		bottom: number
	}[] = []
	for (const view of targets.values()) {
		const frame = boxOf(view)
		const visible = {
			left: Math.max(frame.left, screen.left),
			top: Math.max(frame.top, screen.top),
			right: Math.min(frame.right, screen.right),
			bottom: Math.min(frame.bottom, screen.bottom),
		}
		if (visible.right <= visible.left || visible.bottom <= visible.top) continue
		const allowed = { ...screen }
		for (let node = view.parent as NativeView | undefined; node; node = node.parent) {
			if (!node.clipsToBounds) continue
			const box = boxOf(node)
			allowed.left = Math.max(allowed.left, box.left)
			allowed.top = Math.max(allowed.top, box.top)
			allowed.right = Math.min(allowed.right, box.right)
			allowed.bottom = Math.min(allowed.bottom, box.bottom)
		}
		const bands = {
			left: Math.max(0, allowed.left - visible.left),
			top: Math.max(0, allowed.top - visible.top),
			right: Math.max(0, visible.right - allowed.right),
			bottom: Math.max(0, visible.bottom - allowed.bottom),
		}
		if (Object.values(bands).some((band) => band > 0.5)) dead.push({ view, frame, ...bands })
	}
	return dead
}
