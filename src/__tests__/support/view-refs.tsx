import { View, type ViewRef } from 'nitro-ui-renderer'
import jsxRuntime from 'react/jsx-runtime'

type Jsx = (...args: unknown[]) => unknown
type Runtime = Record<'jsx' | 'jsxs', Jsx>
type Props = Record<string, unknown> & { ref?: unknown }

const runtime = jsxRuntime as unknown as Runtime

/**
 * Records the mounted `View`s whose props match, in mount order, keeping their own refs working.
 * `onView` runs for each before the view's own ref does, and may return a stand-in that the
 * list and the view's own ref get instead.
 * Returns the list and a function that stops recording.
 */
export function recordViewRefs(
	matches: (props: Props) => boolean,
	onView?: (view: ViewRef) => ViewRef | void,
) {
	const views: ViewRef[] = []
	const standIns = new WeakMap<ViewRef, ViewRef>()
	const wrapped = { jsx: runtime.jsx, jsxs: runtime.jsxs }
	const withRecordingRef = (args: unknown[]) => {
		const props = args[1] as Props | undefined
		if (args[0] !== View || !props || !matches(props)) return args
		const own = props.ref
		const ref = (mounted: ViewRef | null) => {
			let view = mounted
			if (mounted) {
				view = standIns.get(mounted) ?? onView?.(mounted) ?? mounted
				standIns.set(mounted, view)
				if (!views.includes(view)) views.push(view)
			}
			if (typeof own === 'function') return own(view)
			if (own && typeof own === 'object') (own as { current: unknown }).current = view
		}
		return [args[0], { ...props, ref }, ...args.slice(2)]
	}
	const installed: Runtime = {
		jsx: (...args) => wrapped.jsx(...withRecordingRef(args)),
		jsxs: (...args) => wrapped.jsxs(...withRecordingRef(args)),
	}
	runtime.jsx = installed.jsx
	runtime.jsxs = installed.jsxs
	const stop = () => {
		if (runtime.jsx === installed.jsx) runtime.jsx = wrapped.jsx
		if (runtime.jsxs === installed.jsxs) runtime.jsxs = wrapped.jsxs
	}
	return { views, stop }
}
