import React, {
	createContext,
	useContext,
	useEffect,
	useImperativeHandle,
	useInsertionEffect,
	useRef,
	useState,
	type Ref,
} from 'react'
import { Platform } from 'nitro-ui-core'
import { useBackHandler } from 'app-backhandler'
import { StatusBar } from 'app-statusbar'
import {
	ScrollView as NitroScrollView,
	type ScrollEvent,
	type ScrollViewProps,
	type ViewRef,
} from 'nitro-ui-renderer'
import { usePanGesture, useTapGesture } from '../../../hooks/gestures'
import type { FinalizeEvent, GestureEvent } from '../../../hooks/gestures/types'
import { useReducedMotion } from '../../../hooks/use-reduced-motion'
import { settleIndex } from '../../../screens/material-top-tabs/pager-math'
import type { ThemeKey } from '../../../theme/resolve'
import {
	AnimatedValue,
	Easing,
	applyOpacity,
	applyTranslateY,
	useAnimatedValue,
	type Apply,
} from '../utils/Animated'
import {
	DRAG_ACTIVE_OFFSET_Y,
	DRAG_FAIL_OFFSET_X,
	FIT_POINT,
	OVERLAY_OPACITY,
	OVERLAY_TRANSITION,
	SCROLL_HANDOFF_FAIL_OFFSET_Y,
	SHEET_CURVE,
	easeDuration,
	releasePosition,
	resisted,
	sheetPositions,
	snapPointsFor,
	type SnapPointsMode,
} from '../utils/sheet'
import { createSheetMachine } from '../utils/sheet-machine'
import { View } from 'unistyles'
import { themed } from '../../../theme/styles'

const HIDDEN_OFFSET = 10000.1
const MEASURE_POLL_MS = 50
const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const
const PAGE_SCROLL_MS = 300

type SheetContextValue = {
	open: boolean
	hasFit: boolean
	frameSize: number
	stableFrameSize: number
	dismissOnOverlayPress: boolean
	close: () => void
	setScrolledToTop: (atTop: boolean | undefined) => void
	setScrollLock: (lock: ((locked: boolean) => void) | undefined) => void
	setDragBlocker: (blocker: (() => Frame) | undefined) => void
}

const SheetContext = createContext<SheetContextValue | null>(null)

const useSheetContext = () => {
	const context = useContext(SheetContext)
	if (!context) throw new Error('Sheet parts must be rendered inside a Sheet')
	return context
}

function useBoundRef(value: AnimatedValue, apply: Apply) {
	const unbind = useRef<(() => void) | undefined>(undefined)
	return (view: ViewRef | null) => {
		unbind.current?.()
		unbind.current = view ? value.bind(view, apply) : undefined
	}
}

export type SheetProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	snapPointsMode?: SnapPointsMode
	snapPoints?: number[]
	modal?: boolean
	closeOnBack?: boolean
	dismissOnOverlayPress?: boolean
	dismissOnSnapToBottom?: boolean
	transition?: 'quickLessBouncy'
	children?: React.ReactNode
}

type SheetOverlayProps = { transition?: 'medium'; opacity?: string }

function SheetOverlay(_props: SheetOverlayProps) {
	return null
}

function OverlayLayer({ opacity }: { opacity: number }) {
	const { open, dismissOnOverlayPress, close } = useSheetContext()
	const reducedMotion = useReducedMotion()
	const value = useAnimatedValue(0)
	const ref = useBoundRef(value, applyOpacity)
	const tap = useTapGesture({
		onActivate: () => {
			if (dismissOnOverlayPress) close()
		},
	})

	useEffect(() => {
		const to = open ? opacity : 0
		if (reducedMotion) value.set(to)
		else value.springFor(to, OVERLAY_TRANSITION.duration, OVERLAY_TRANSITION.dampingRatio)
	}, [value, open, opacity, reducedMotion])

	return (
		<View
			ref={ref}
			style={themed.background('shadow-color')}
			layout={FILL}
			gestureRecognizers={tap.recognizers}
			isUserInteractionEnabled={open}
		/>
	)
}

function SheetBackground({ backgroundColor = 'background' }: { backgroundColor?: ThemeKey }) {
	const { frameSize } = useSheetContext()
	return (
		<View
			style={[
				themed.background(backgroundColor),
				{ cornerRadius: 16, maskedCorners: ['topLeft', 'topRight'] },
			]}
			isUserInteractionEnabled={false}
			layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: -frameSize }}
		/>
	)
}

function SheetContainer({
	children,
	ref,
}: {
	children?: React.ReactNode
	ref?: Ref<ViewRef | null>
}) {
	const { open, hasFit, stableFrameSize } = useSheetContext()
	return (
		<View
			ref={ref}
			layout={{
				flex: hasFit ? 0 : 1,
				width: '100%',
				maxHeight: '100%',
				height: hasFit && !open && stableFrameSize ? stableFrameSize : undefined,
			}}>
			{children}
		</View>
	)
}

type Frame = { x: number; y: number; width: number; height: number }

type ScrollViewHandle = NonNullable<ScrollViewProps['ref']> extends React.Ref<infer T> ? T : never

/**
 * A scroll view inside a sheet. By default it hands a downward drag from its top to the sheet and
 * scrolls otherwise. With `dragHandoff={false}` it keeps its drags to itself, like a plain scroll view
 * in a tamagui sheet: a drag that starts on it never drags the sheet on Android, and on iOS only does
 * while its content does not scroll.
 */
function SheetScrollView({
	layout,
	onScroll,
	ref,
	dragHandoff = true,
	...props
}: ScrollViewProps & { dragHandoff?: boolean }): React.JSX.Element {
	const { setScrolledToTop, setScrollLock, setDragBlocker } = useSheetContext()
	const scrollRef = useRef<ScrollViewHandle | null>(null)
	useImperativeHandle(ref, () => scrollRef.current as ScrollViewHandle, [])

	useEffect(() => {
		if (!dragHandoff) return
		setScrolledToTop(true)
		return () => setScrolledToTop(undefined)
	}, [dragHandoff, setScrolledToTop])

	useEffect(() => {
		if (!dragHandoff) return
		setScrollLock((locked) => {
			if (scrollRef.current) scrollRef.current.scrollEnabled = !locked
		})
		return () => setScrollLock(undefined)
	}, [dragHandoff, setScrollLock])

	useEffect(() => {
		if (dragHandoff || Platform.OS !== 'android') return
		setDragBlocker(() => scrollRef.current!.getFrameInWindow())
		return () => setDragBlocker(undefined)
	}, [dragHandoff, setDragBlocker])

	const atTop = useRef(true)
	const handleScroll = (event: ScrollEvent) => {
		const top = event.contentOffset.y <= 0
		if (top !== atTop.current) {
			atTop.current = top
			setScrolledToTop(top)
		}
		onScroll?.(event)
	}

	if (!dragHandoff)
		return <NitroScrollView ref={scrollRef} layout={{ flex: 1, ...layout }} {...props} />

	return (
		<NitroScrollView
			ref={scrollRef}
			isNestedScrollingEnabled
			layout={{ flex: 1, ...layout }}
			onScroll={handleScroll}
			{...props}
		/>
	)
}

/**
 * Props that make a list in a sheet hand a downward drag from its top to the sheet and scroll
 * otherwise, like {@link SheetScrollView}.
 */
function useSheetListHandoff() {
	const { setScrolledToTop, setScrollLock } = useSheetContext()
	const [locked, setLocked] = useState(false)
	const atTop = useRef(true)

	useEffect(() => {
		setScrolledToTop(true)
		setScrollLock(setLocked)
		return () => {
			setScrolledToTop(undefined)
			setScrollLock(undefined)
		}
	}, [setScrolledToTop, setScrollLock])

	return {
		scrollEnabled: !locked,
		isNestedScrollingEnabled: true,
		onScroll: (event: { offset: number }) => {
			const top = event.offset <= 0
			if (top === atTop.current) return
			atTop.current = top
			setScrolledToTop(top)
		},
	}
}

export type PagingScrollViewRef = {
	scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void
}

const applyScrollOffset: Apply = (view, value) => applyTranslateY(view, -value)

/** A vertical `pagingEnabled` scroll view whose first page hands downward drags to the sheet. */
function SheetPagingScrollView({
	ref,
	onLayout,
	children,
}: {
	ref?: Ref<PagingScrollViewRef>
	onLayout?: (height: number) => void
	children?: React.ReactNode
}) {
	const { frameSize, setScrolledToTop } = useSheetContext()
	const offset = useAnimatedValue(0)
	const bindContent = useBoundRef(offset, applyScrollOffset)
	const [page, setPage] = useState(0)
	const pages = React.Children.count(children)
	const maxOffset = Math.max(0, (pages - 1) * frameSize)
	const startOffset = useRef(0)

	useEffect(() => {
		if (frameSize > 0) onLayout?.(frameSize)
	}, [frameSize])

	useEffect(() => setScrolledToTop(page === 0), [page, setScrolledToTop])
	useEffect(() => () => setScrolledToTop(undefined), [setScrolledToTop])

	const scrollTo = (y: number, animated: boolean) => {
		const to = Math.min(Math.max(y, 0), maxOffset)
		if (animated) offset.timing(to, { duration: PAGE_SCROLL_MS })
		else offset.set(to)
		if (frameSize > 0) setPage(Math.round(to / frameSize))
	}

	useImperativeHandle(ref, () => ({
		scrollTo: ({ y = 0, animated = true }) => scrollTo(y, animated),
	}))

	const pan = usePanGesture({
		activeOffsetY: DRAG_ACTIVE_OFFSET_Y,
		failOffsetY: [
			page >= pages - 1 ? SCROLL_HANDOFF_FAIL_OFFSET_Y[0] : Number.NEGATIVE_INFINITY,
			page === 0 ? -SCROLL_HANDOFF_FAIL_OFFSET_Y[0] : Number.POSITIVE_INFINITY,
		],
		onActivate: () => {
			startOffset.current = offset.value
		},
		onUpdate: (e) => {
			offset.set(Math.min(Math.max(startOffset.current - e.translationY, 0), maxOffset))
		},
		onDeactivate: (e) => {
			if (frameSize <= 0) return
			const startPage = Math.round(startOffset.current / frameSize)
			const target = e.canceled
				? startPage
				: settleIndex(offset.value / frameSize, e.velocityY, startPage, pages)
			scrollTo(target * frameSize, true)
		},
	})

	return (
		<View layout={{ flex: 1, overflow: 'hidden' }} gestureRecognizers={pan.recognizers}>
			<View
				ref={bindContent}
				layout={{ flexShrink: 0, height: frameSize > 0 ? pages * frameSize : undefined }}>
				{children}
			</View>
		</View>
	)
}

function frameHeight(view: ViewRef | null) {
	try {
		return view ? Math.round(view.getFrame().height) : 0
	} catch {
		return 0
	}
}

function parseOverlayOpacity(value: string | undefined) {
	const parsed = value === undefined ? NaN : parseFloat(value)
	return Number.isNaN(parsed) ? OVERLAY_OPACITY : parsed
}

type SheetLatest = {
	open: boolean
	reducedMotion: boolean
}

function useSheetMachine(
	getLatest: () => SheetLatest,
	y: AnimatedValue,
	setVisible: (visible: boolean) => void,
) {
	const [machine] = useState(() =>
		createSheetMachine({
			isOpen: () => getLatest().open,
			jumpTo: (position) => y.set(position),
			moveTo: (position, velocityY) => {
				if (getLatest().reducedMotion) {
					y.set(position)
					return 0
				}
				const distance = position - y.value
				const speed = distance === 0 ? 0 : velocityY * Math.sign(distance)
				return y.timing(position, {
					duration: easeDuration(distance, speed) * 1000,
					easing: Easing.bezier(...SHEET_CURVE),
				})
			},
			hide: () => setVisible(false),
			after: (ms, callback) => {
				const timer = setTimeout(callback, ms)
				return () => clearTimeout(timer)
			},
		}),
	)
	return machine
}

function SheetRoot({
	open,
	onOpenChange,
	snapPointsMode = 'percent',
	snapPoints,
	modal = false,
	closeOnBack = false,
	dismissOnOverlayPress = true,
	dismissOnSnapToBottom = false,
	children,
}: SheetProps) {
	const hasFit = snapPointsMode === 'fit'
	const reducedMotion = useReducedMotion()
	const [scrolledToTop, setScrolledToTop] = useState<boolean | undefined>(undefined)
	const points = snapPointsFor(snapPoints ?? (hasFit ? [FIT_POINT] : [80]), dismissOnSnapToBottom)
	const percent = hasFit ? undefined : (snapPoints ?? [80])[0]

	const [visible, setVisible] = useState(open)
	if (open && !visible) setVisible(true)
	const [size, setSize] = useState({ screen: 0, sheet: 0 })
	const [stableSheet, setStableSheet] = useState(0)
	if (open && size.sheet && size.sheet !== stableSheet) setStableSheet(size.sheet)

	const rootRef = useRef<ViewRef | null>(null)
	const sheetRef = useRef<ViewRef | null>(null)
	const y = useAnimatedValue(HIDDEN_OFFSET)
	const bindSheet = useBoundRef(y, applyTranslateY)

	const latest = useRef({ open, onOpenChange, dismissOnSnapToBottom, reducedMotion })
	useInsertionEffect(() => {
		latest.current = { open, onOpenChange, dismissOnSnapToBottom, reducedMotion }
	})

	useEffect(() => {
		if (!visible || !open) return
		let timer: ReturnType<typeof setTimeout>
		// No per-view layout event yet: https://github.com/Jellify-Music/Re-Jellify/issues/247
		const measure = () => {
			const screen = frameHeight(rootRef.current)
			const sheet = frameHeight(sheetRef.current)
			setSize((previous) =>
				previous.screen === screen && previous.sheet === sheet
					? previous
					: { screen, sheet },
			)
			timer = setTimeout(measure, MEASURE_POLL_MS)
		}
		measure()
		return () => clearTimeout(timer)
	}, [visible, open])

	const lightensStatusBar = Platform.OS === 'android' && modal && visible
	useEffect(() => {
		if (!lightensStatusBar) return
		StatusBar.setModalOpen(true)
		return () => StatusBar.setModalOpen(false)
	}, [lightensStatusBar])

	const frameSize = open ? size.sheet : stableSheet
	const positions = sheetPositions(snapPointsMode, points, size.screen, frameSize)
	const measured = size.screen > 0 && frameSize > 0

	const machine = useSheetMachine(() => latest.current, y, setVisible)

	useEffect(() => {
		machine.sync({ open, measured, screenSize: size.screen, openPosition: positions[0]! })
	}, [machine, open, measured, positions[0], size.screen, reducedMotion])

	useEffect(() => () => machine.dispose(), [machine])

	const startY = useRef(0)
	const currentY = useRef(0)
	const scrollLock = useRef<((locked: boolean) => void) | undefined>(undefined)
	const dragBlocker = useRef<(() => Frame) | undefined>(undefined)
	const dragOptions = {
		enabled: scrolledToTop !== false,
		activeOffsetY: DRAG_ACTIVE_OFFSET_Y,
		failOffsetX: DRAG_FAIL_OFFSET_X,
		...(scrolledToTop ? { failOffsetY: SCROLL_HANDOFF_FAIL_OFFSET_Y } : {}),
		shouldBegin: (e: GestureEvent) => {
			const blocked = dragBlocker.current?.()
			if (!blocked || !e.view) return true
			const origin = e.view.getFrameInWindow()
			const startX = origin.x + e.x - e.translationX
			const startY = origin.y + e.y - e.translationY
			return !(
				startX >= blocked.x &&
				startX <= blocked.x + blocked.width &&
				startY >= blocked.y &&
				startY <= blocked.y + blocked.height
			)
		},
		onActivate: () => {
			machine.dragStart()
			startY.current = y.value
			scrollLock.current?.(true)
		},
		onUpdate: (e: GestureEvent) => {
			currentY.current = resisted(startY.current + e.translationY, positions[0]!)
			y.set(currentY.current)
		},
		onDeactivate: (e: FinalizeEvent) => {
			scrollLock.current?.(false)
			if (!machine.dragEnd()) return
			const index = e.canceled
				? 0
				: releasePosition(positions, currentY.current, e.velocityY, frameSize)
			if (latest.current.dismissOnSnapToBottom && index === positions.length - 1) {
				machine.releaseVelocity(e.velocityY)
				latest.current.onOpenChange(false)
				return
			}
			machine.settle(positions[index]!, e.canceled ? 0 : e.velocityY)
		},
	}
	const pan = usePanGesture(dragOptions)

	const close = () => latest.current.onOpenChange(false)
	useBackHandler(Platform.OS === 'android' && closeOnBack && open, close)
	const context: SheetContextValue = {
		open,
		hasFit,
		frameSize: size.sheet,
		stableFrameSize: stableSheet,
		dismissOnOverlayPress,
		close,
		setScrolledToTop,
		setScrollLock: (lock) => {
			scrollLock.current = lock
		},
		setDragBlocker: (blocker) => {
			dragBlocker.current = blocker
		},
	}

	if (!visible) return null

	const overlays: React.ReactElement<{ opacity?: string }>[] = []
	const content: React.ReactNode[] = []
	React.Children.forEach(children, (child) => {
		if (React.isValidElement<{ opacity?: string }>(child) && child.type === SheetOverlay)
			overlays.push(child)
		else content.push(child)
	})

	return (
		<SheetContext.Provider value={context}>
			<View ref={rootRef} layout={FILL} isUserInteractionEnabled={open}>
				{overlays.map((overlay, index) => (
					<OverlayLayer
						key={index}
						opacity={parseOverlayOpacity(overlay.props.opacity)}
					/>
				))}
				<View
					ref={(view) => {
						sheetRef.current = view
						bindSheet(view)
					}}
					layout={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 0,
						maxHeight: '100%',
						height: percent === undefined ? undefined : `${percent}%`,
					}}>
					<View
						layout={hasFit ? undefined : { flex: 1 }}
						gestureRecognizers={pan.recognizers}>
						{content}
					</View>
				</View>
			</View>
		</SheetContext.Provider>
	)
}

export const Sheet = Object.assign(SheetRoot, {
	Overlay: SheetOverlay,
	Background: SheetBackground,
	Container: SheetContainer,
	ScrollView: SheetScrollView,
	useListHandoff: useSheetListHandoff,
	PagingScrollView: SheetPagingScrollView,
})

export default Sheet
