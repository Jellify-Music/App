import React, { useEffect, useRef, useState } from 'react'
import type { EventHandler } from '../../../../types/Events'
import Icon from '../icon'
import {
	leftUnderlayOpacity,
	rightUnderlayOpacity,
	useSwipeableRowGesture,
} from '../../../../hooks/gestures/row'
import {
	notifySwipeableRowClosed,
	notifySwipeableRowOpened,
	registerSwipeableRow,
	unregisterSwipeableRow,
} from './registery'
import { SwipeableRowProvider } from './context'
import type { SwipeAction, QuickAction } from '../../../../hooks/gestures/types'
import {
	AnimatedValue,
	Easing,
	applyTranslateX,
	useBoundRef,
	type Apply,
} from '../../utils/Animated'
import { usePressable } from '../../../../theme/pressable'
import { View } from 'unistyles'
import { themed } from '../../../../theme/styles'
import { isLiquidGlassSupported, LiquidGlassView } from 'nitro-ui-glass'
import type { ViewProps } from 'nitro-ui-renderer'
import { useTheme } from '../../../../theme/ThemeProvider'
import type { ThemeKey } from '../../../../theme/resolve'
import { glassTint } from '../../../../utils/glass'

type SwipeableRowProps = {
	children: React.ReactNode
	id?: string
	onPress?: EventHandler
	onLongPress?: EventHandler
	leftAction?: SwipeAction | null // immediate action on right swipe
	leftActions?: QuickAction[] | null // quick action menu on right swipe
	rightAction?: SwipeAction | null // legacy immediate action on left swipe
	rightActions?: QuickAction[] | null // quick action menu on left swipe
	disabled?: boolean
}

const ACTION_SIZE = 48
const ICON_SIZE = 34
const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const

function ActionBackground({
	color,
	layout,
	gestureRecognizers,
	children,
	...props
}: {
	color: ThemeKey
	layout: ViewProps['layout']
	gestureRecognizers?: ViewProps['gestureRecognizers']
	children: React.ReactNode
	testID?: string
	accessible?: boolean
	accessibilityLabel?: string
}) {
	const theme = useTheme()
	return isLiquidGlassSupported ? (
		<LiquidGlassView
			{...props}
			tintColor={glassTint(theme[color])}
			layout={layout}
			gestureRecognizers={gestureRecognizers}>
			{children}
		</LiquidGlassView>
	) : (
		<View
			{...props}
			style={themed.background(color)}
			layout={layout}
			gestureRecognizers={gestureRecognizers}>
			{children}
		</View>
	)
}

function QuickActionButton({
	testID,
	action,
	onPress,
}: {
	testID: string
	action: QuickAction
	onPress: () => void
}) {
	const pressable = usePressable({ onPress, opacity: 0.8 })
	return (
		<ActionBackground
			testID={testID}
			accessible
			accessibilityLabel={action.label}
			color={action.color}
			layout={{
				width: ACTION_SIZE,
				height: ACTION_SIZE,
				alignItems: 'center',
				justifyContent: 'center',
			}}
			gestureRecognizers={pressable}>
			<Icon name={action.icon} color='background' size={ICON_SIZE} />
		</ActionBackground>
	)
}

type SwipeUnderlaysProps = {
	translation: AnimatedValue
	isMenuOpen: boolean
	maxLeft: number
	maxRight: number
	measuredLeftWidth: number
	measuredRightWidth: number
	leftAction?: SwipeAction | null | undefined
	leftActions?: QuickAction[] | null | undefined
	rightAction?: SwipeAction | null | undefined
	rightActions?: QuickAction[] | null | undefined
	close: () => void
}

function useSwiped(translation: AnimatedValue) {
	const [swiped, setSwiped] = useState(translation.value !== 0)
	useEffect(() => {
		if (translation.value !== 0) setSwiped(true)
		return translation.subscribe(() => setSwiped(true))
	}, [translation])
	return swiped
}

function SwipeUnderlays({ translation, isMenuOpen, ...props }: SwipeUnderlaysProps) {
	const swiped = useSwiped(translation)
	if (!swiped && !isMenuOpen) return null
	return <SwipeUnderlayViews translation={translation} isMenuOpen={isMenuOpen} {...props} />
}

function SwipeUnderlayViews({
	translation,
	isMenuOpen,
	maxLeft,
	maxRight,
	measuredLeftWidth,
	measuredRightWidth,
	leftAction,
	leftActions,
	rightAction,
	rightActions,
	close,
}: SwipeUnderlaysProps) {
	const applyLeftOpacity: Apply = (view, value) => {
		view.opacity = leftUnderlayOpacity(value, maxLeft)
	}
	const applyRightOpacity: Apply = (view, value) => {
		view.opacity = rightUnderlayOpacity(value, maxRight)
	}
	const hasLeftMenu = !!leftActions && leftActions.length > 0
	const hasRightMenu = !!rightActions && rightActions.length > 0
	const leftSingleRef = useBoundRef(translation, applyLeftOpacity)
	const leftMenuRef = useBoundRef(translation, applyLeftOpacity)
	const rightSingleRef = useBoundRef(translation, applyRightOpacity)
	const rightMenuRef = useBoundRef(translation, applyRightOpacity)

	return (
		<>
			{leftAction && !leftActions && (
				<View ref={leftSingleRef} layout={FILL} isUserInteractionEnabled={false}>
					<ActionBackground
						color={leftAction.color}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							paddingLeft: 7,
						}}>
						<Icon name={leftAction.icon} color='background' size={ICON_SIZE} />
					</ActionBackground>
				</View>
			)}

			{hasLeftMenu && (
				<View
					ref={leftMenuRef}
					layout={{
						position: 'absolute',
						left: 0,
						width: measuredLeftWidth,
						top: 0,
						bottom: 0,
					}}
					isUserInteractionEnabled={isMenuOpen}>
					<View
						style={themed.background('background')}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'flex-start',
						}}>
						{leftActions.map((action, idx) => (
							<QuickActionButton
								key={`left-quick-action-${idx}`}
								testID={`quick-action-left-${idx}`}
								action={action}
								onPress={() => {
									action.onPress()
									close()
								}}
							/>
						))}
					</View>
				</View>
			)}

			{rightAction && !rightActions && (
				<View ref={rightSingleRef} layout={FILL} isUserInteractionEnabled={false}>
					<ActionBackground
						color={rightAction.color}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'flex-end',
							paddingRight: 7,
						}}>
						<Icon name={rightAction.icon} color='background' size={ICON_SIZE} />
					</ActionBackground>
				</View>
			)}

			{hasRightMenu && (
				<View
					ref={rightMenuRef}
					layout={{
						position: 'absolute',
						right: 0,
						width: Math.abs(measuredRightWidth),
						top: 0,
						bottom: 0,
					}}
					isUserInteractionEnabled={isMenuOpen}>
					<View
						style={themed.background('background')}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'flex-end',
						}}>
						{rightActions.map((action, idx) => (
							<QuickActionButton
								key={`quick-action-${idx}`}
								testID={`quick-action-right-${idx}`}
								action={action}
								onPress={() => {
									action.onPress()
									close()
								}}
							/>
						))}
					</View>
				</View>
			)}
		</>
	)
}

function CloseOverlay({
	translation,
	closeRef,
}: {
	translation: AnimatedValue
	closeRef: React.RefObject<() => void>
}) {
	const closePress = usePressable({ onPress: () => closeRef.current() })
	const ref = useBoundRef(translation, applyTranslateX)
	return <View ref={ref} layout={FILL} gestureRecognizers={closePress} />
}

/**
 * Shared swipeable row using a Pan gesture. One action allowed per side for simplicity,
 * consistent thresholds and snap behavior across the app.
 */
export default function SwipeableRow({
	children,
	id: stableId,
	onPress,
	onLongPress,
	leftAction,
	leftActions,
	rightAction,
	rightActions,
	disabled,
}: SwipeableRowProps) {
	const [translation] = useState(() => new AnimatedValue(0))
	const [rowId] = useState(
		() => stableId ?? `swipeable-row-${Math.random().toString(36).slice(2)}`,
	)
	const [isMenuOpen, setIsMenuOpen] = useState(false)
	const defaultMaxLeft = 120
	const defaultMaxRight = -120

	const hasRightSide = !!rightAction || (rightActions && rightActions.length > 0)
	const measuredRightWidth =
		rightActions && rightActions.length > 0 ? rightActions.length * ACTION_SIZE : 0
	const maxRight = hasRightSide
		? rightActions && rightActions.length > 0
			? -Math.max(0, measuredRightWidth)
			: defaultMaxRight
		: 0

	const hasLeftSide = !!leftAction || (leftActions && leftActions.length > 0)
	const measuredLeftWidth =
		leftActions && leftActions.length > 0 ? leftActions.length * ACTION_SIZE : 0
	const maxLeft = hasLeftSide
		? leftActions && leftActions.length > 0
			? Math.max(0, measuredLeftWidth)
			: defaultMaxLeft
		: 0

	const syncClosedState = () => {
		setIsMenuOpen(false)
		notifySwipeableRowClosed(rowId)
	}

	const close = () => {
		syncClosedState()
		translation.timing(0, { duration: 160, easing: Easing.out(Easing.cubic) })
	}

	const closeRef = useRef(close)
	useEffect(() => {
		closeRef.current = close
	})

	const openMenu = () => {
		setIsMenuOpen(true)
		notifySwipeableRowOpened(rowId)
	}

	useEffect(() => {
		registerSwipeableRow(rowId, () => closeRef.current())
		return () => {
			unregisterSwipeableRow(rowId)
		}
	}, [rowId])

	const { panRecognizers, press } = useSwipeableRowGesture({
		tx: translation,
		maxLeft,
		maxRight,
		hasLeftSide: !!hasLeftSide,
		hasRightSide: !!hasRightSide,
		isMenuOpen,
		disabled,
		onPress,
		onLongPress,
		leftAction,
		leftActions,
		rightAction,
		rightActions,
		openMenu,
		close,
		syncClosedState,
	})

	const pressable = usePressable(press)

	const fgRef = useBoundRef(translation, applyTranslateX)

	if (disabled) return <>{children}</>

	return (
		<View
			layout={{ position: 'relative', overflow: 'hidden' }}
			gestureRecognizers={panRecognizers}>
			<SwipeUnderlays
				translation={translation}
				isMenuOpen={isMenuOpen}
				maxLeft={maxLeft}
				maxRight={maxRight}
				measuredLeftWidth={measuredLeftWidth}
				measuredRightWidth={measuredRightWidth}
				leftAction={leftAction}
				leftActions={leftActions}
				rightAction={rightAction}
				rightActions={rightActions}
				close={close}
			/>

			<SwipeableRowProvider
				value={{
					tx: translation,
					leftWidth: measuredLeftWidth,
					rightWidth: Math.abs(measuredRightWidth),
				}}>
				<View
					ref={fgRef}
					isUserInteractionEnabled={!isMenuOpen}
					accessible={false}
					gestureRecognizers={pressable}>
					{children}
				</View>
			</SwipeableRowProvider>

			{isMenuOpen && <CloseOverlay translation={translation} closeRef={closeRef} />}
		</View>
	)
}
