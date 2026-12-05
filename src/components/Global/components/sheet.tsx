import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import {
	ScrollView as NitroScrollView,
	View,
	type ScrollViewProps,
	type ViewRef,
} from 'nitro-ui-renderer'
import { usePanGesture, useTapGesture } from '../../../hooks/gestures'
import { backgroundColorClass } from '../../../theme/classes'
import type { ThemeKey } from '../../../theme/resolve'
import { radiusTokens } from '../../../theme/tokens'
import {
	AnimatedValue,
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
	SHEET_TRANSITION,
	releasePosition,
	resisted,
	sheetPositions,
	snapPointsFor,
	type SnapPointsMode,
} from '../utils/sheet'

const HIDDEN_OFFSET = 10000.1
const MEASURE_POLL_MS = 50
const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const

type SheetContextValue = {
	open: boolean
	hasFit: boolean
	frameSize: number
	stableFrameSize: number
	dismissOnOverlayPress: boolean
	close: () => void
}

const SheetContext = createContext<SheetContextValue | null>(null)

const useSheetContext = () => {
	const context = useContext(SheetContext)
	if (!context) throw new Error('Sheet parts must be rendered inside a Sheet')
	return context
}

function useBoundRef(value: AnimatedValue, apply: Apply) {
	const unbind = useRef<(() => void) | undefined>(undefined)
	return useCallback(
		(view: ViewRef | null) => {
			unbind.current?.()
			unbind.current = view ? value.bind(view, apply) : undefined
		},
		[value, apply],
	)
}

export type SheetProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	snapPointsMode?: SnapPointsMode
	snapPoints?: number[]
	modal?: boolean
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
	const value = useAnimatedValue(0)
	const ref = useBoundRef(value, applyOpacity)
	const tap = useTapGesture({
		onActivate: () => {
			if (dismissOnOverlayPress) close()
		},
	})

	useEffect(() => {
		value.springFor(
			open ? opacity : 0,
			OVERLAY_TRANSITION.duration,
			OVERLAY_TRANSITION.dampingRatio,
		)
	}, [value, open, opacity])

	return (
		<View
			ref={ref}
			className={backgroundColorClass['shadow-color']}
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
			className={backgroundColorClass[backgroundColor]}
			style={{ cornerRadius: radiusTokens['6'], maskedCorners: ['topLeft', 'topRight'] }}
			isUserInteractionEnabled={false}
			layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: -frameSize }}
		/>
	)
}

function SheetContainer({ children }: { children?: React.ReactNode }) {
	const { open, hasFit, stableFrameSize } = useSheetContext()
	return (
		<View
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

/** Scroll handoff to drag-to-dismiss is missing: https://github.com/Jellify-Music/Re-Jellify/issues/243 */
function SheetScrollView({ layout, ...props }: ScrollViewProps) {
	return <NitroScrollView isNestedScrollingEnabled layout={{ flex: 1, ...layout }} {...props} />
}

function parseOverlayOpacity(value: string | undefined) {
	const parsed = value === undefined ? NaN : parseFloat(value)
	return Number.isNaN(parsed) ? OVERLAY_OPACITY : parsed
}

function SheetRoot({
	open,
	onOpenChange,
	snapPointsMode = 'percent',
	snapPoints,
	dismissOnOverlayPress = true,
	dismissOnSnapToBottom = false,
	children,
}: SheetProps) {
	const hasFit = snapPointsMode === 'fit'
	const points = snapPointsFor(snapPoints ?? (hasFit ? [FIT_POINT] : [80]), dismissOnSnapToBottom)
	const percent = hasFit ? undefined : (snapPoints ?? [80])[0]

	const [visible, setVisible] = useState(open)
	if (open && !visible) setVisible(true)
	const [size, setSize] = useState({ screen: 0, sheet: 0 })
	const stableSheet = useRef(0)
	if (open && size.sheet) stableSheet.current = size.sheet

	const rootRef = useRef<ViewRef | null>(null)
	const sheetRef = useRef<ViewRef | null>(null)
	const y = useAnimatedValue(HIDDEN_OFFSET)
	const bindSheet = useBoundRef(y, applyTranslateY)

	const latest = useRef({ open, onOpenChange, dismissOnSnapToBottom })
	latest.current = { open, onOpenChange, dismissOnSnapToBottom }

	useEffect(() => {
		if (!visible || !open) return
		let timer: ReturnType<typeof setTimeout>
		// No per-view layout event yet: https://github.com/Jellify-Music/Re-Jellify/issues/247
		const measure = () => {
			const screen = Math.round(rootRef.current?.getFrame().height ?? 0)
			const sheet = Math.round(sheetRef.current?.getFrame().height ?? 0)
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

	const frameSize = open ? size.sheet : stableSheet.current
	const positions = useMemo(
		() => sheetPositions(snapPointsMode, points, size.screen, frameSize),
		[snapPointsMode, points.join(','), size.screen, frameSize],
	)
	const measured = size.screen > 0 && frameSize > 0

	const shown = useRef(false)
	const dragging = useRef(false)
	const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

	useEffect(() => {
		if (!measured || dragging.current) return
		clearTimeout(hideTimer.current)
		if (open) {
			if (!shown.current) {
				shown.current = true
				y.set(size.screen)
			}
			y.springFor(positions[0]!, SHEET_TRANSITION.duration, SHEET_TRANSITION.dampingRatio)
			return
		}
		if (!shown.current) return
		const duration = y.springFor(
			size.screen,
			SHEET_TRANSITION.duration,
			SHEET_TRANSITION.dampingRatio,
		)
		hideTimer.current = setTimeout(() => {
			shown.current = false
			setVisible(false)
		}, duration)
	}, [open, measured, positions[0], size.screen])

	useEffect(() => () => clearTimeout(hideTimer.current), [])

	const startY = useRef(0)
	const currentY = useRef(0)
	const pan = usePanGesture({
		activeOffsetY: DRAG_ACTIVE_OFFSET_Y,
		failOffsetX: DRAG_FAIL_OFFSET_X,
		onActivate: () => {
			dragging.current = true
			startY.current = y.value
		},
		onUpdate: (e) => {
			currentY.current = resisted(startY.current + e.translationY, positions[0]!)
			y.set(currentY.current)
		},
		onDeactivate: (e) => {
			dragging.current = false
			const index = e.canceled
				? 0
				: releasePosition(positions, currentY.current, e.velocityY, frameSize)
			if (latest.current.dismissOnSnapToBottom && index === positions.length - 1) {
				latest.current.onOpenChange(false)
				return
			}
			y.springFor(positions[index]!, SHEET_TRANSITION.duration, SHEET_TRANSITION.dampingRatio)
		},
	})

	const close = useCallback(() => latest.current.onOpenChange(false), [])
	const context = useMemo<SheetContextValue>(
		() => ({
			open,
			hasFit,
			frameSize: size.sheet,
			stableFrameSize: stableSheet.current,
			dismissOnOverlayPress,
			close,
		}),
		[open, hasFit, size.sheet, dismissOnOverlayPress, close],
	)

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
})

export default Sheet
