import { useEffect, useState, type ReactNode } from 'react'
import { useRootContext, View, ViewControllerContext } from 'nitro-ui-renderer'

type ViewController = ReturnType<typeof useRootContext>
type Size = { width: number; height: number }
type SizeListener = (size: Size) => void

const listeners = new Set<SizeListener>()
let reportedSize: Size | undefined
let setWindowSize: ((size: Size) => void) | undefined

/**
 * A view of the given size standing in for the window: its children's root view controller reports
 * {@link resizeWindow} through `addOnSizeChangedListener`, as a rotation does.
 */
export function ResizableWindow({ size: initial, children }: { size: Size; children: ReactNode }) {
	const root = useRootContext()
	const [size, setSize] = useState(initial)
	const [controller] = useState(
		() =>
			new Proxy(root, {
				get(target, key) {
					if (key === 'addOnSizeChangedListener')
						return (listener: SizeListener) => {
							listeners.add(listener)
							return { remove: () => listeners.delete(listener) }
						}
					const value = target[key as keyof ViewController]
					return typeof value === 'function' ? value.bind(target) : value
				},
			}),
	)
	useEffect(() => {
		setWindowSize = setSize
		return () => {
			setWindowSize = undefined
		}
	}, [])
	return (
		<ViewControllerContext value={controller}>
			<View layout={size}>{children}</View>
		</ViewControllerContext>
	)
}

/**
 * Resizes the {@link ResizableWindow} and tells its children's size listeners, unless `notify` is false:
 * a layout that changes after mount without a size event, as a reused screen's stale frame does.
 */
export function resizeWindow(size: Size, { notify = true } = {}) {
	reportedSize = size
	setWindowSize?.(size)
	if (notify) for (const listener of [...listeners]) listener(size)
}

/**
 * Makes the frame and size events of its children's root view controller report the given size, leaving
 * the real view controller in place for native components that need it, as the tab bar's navigator does.
 */
export function ReportedWindowSize({
	size: initial,
	children,
}: {
	size: Size
	children: ReactNode
}) {
	const root = useRootContext()
	const [controller] = useState(() => {
		reportedSize = initial
		const view = new Proxy(root.view, {
			get(target, key) {
				if (key === 'getFrame') return () => ({ ...target.getFrame(), ...reportedSize })
				const value = target[key as keyof typeof target]
				return typeof value === 'function' ? value.bind(target) : value
			},
		})
		return new Proxy(root, {
			get(target, key) {
				if (key === 'view') return view
				if (key === 'addOnSizeChangedListener')
					return (listener: SizeListener) => {
						listeners.add(listener)
						return { remove: () => listeners.delete(listener) }
					}
				const value = target[key as keyof ViewController]
				return typeof value === 'function' ? value.bind(target) : value
			},
		})
	})
	return <ViewControllerContext value={controller}>{children}</ViewControllerContext>
}
