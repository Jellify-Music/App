import React, { useCallback, useEffect, useRef, useState } from 'react'
import { View } from 'nitro-ui-renderer'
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
	applyOpacity,
	applyTranslateX,
	useBoundRef,
	type Apply,
} from '../../utils/Animated'
import { usePressable } from '../../../../theme/pressable'
import { backgroundColorClass } from '../../../../theme/classes'
import { getTokenValue } from '../../../../theme/helpers'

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
const TRAILING_CONTROL_WIDTH = 64
const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const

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
		<View
			testID={testID}
			accessible
			accessibilityLabel={action.label}
			className={backgroundColorClass[action.color]}
			layout={{
				width: ACTION_SIZE,
				height: ACTION_SIZE,
				alignItems: 'center',
				justifyContent: 'center',
			}}
			gestureRecognizers={pressable}>
			<Icon name={action.icon} color='background' size={ICON_SIZE} />
		</View>
	)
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
	const tx = useRef<AnimatedValue | null>(null)
	tx.current ??= new AnimatedValue(0)
	const translation = tx.current
	const idRef = useRef<string | undefined>(undefined)
	const [isMenuOpen, setIsMenuOpen] = useState(false)
	const menuOpenSV = useRef({ value: false }).current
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

	if (!idRef.current) {
		idRef.current = stableId ?? `swipeable-row-${Math.random().toString(36).slice(2)}`
	}

	const syncClosedState = () => {
		setIsMenuOpen(false)
		menuOpenSV.value = false
		notifySwipeableRowClosed(idRef.current!)
	}

	const close = () => {
		syncClosedState()
		translation.timing(0, { duration: 160, easing: Easing.out(Easing.cubic) })
	}

	const closeRef = useRef(close)
	closeRef.current = close

	const openMenu = () => {
		setIsMenuOpen(true)
		menuOpenSV.value = true
		notifySwipeableRowOpened(idRef.current!)
	}

	useEffect(() => {
		registerSwipeableRow(idRef.current!, () => closeRef.current())
		return () => {
			unregisterSwipeableRow(idRef.current!)
		}
	}, [])

	const { panRecognizers, pressRecognizers, fgOpacity } = useSwipeableRowGesture({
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

	const applyLeftOpacity = useCallback<Apply>(
		(view, value) => {
			view.opacity = leftUnderlayOpacity(value, maxLeft)
		},
		[maxLeft],
	)
	const applyRightOpacity = useCallback<Apply>(
		(view, value) => {
			view.opacity = rightUnderlayOpacity(value, maxRight)
		},
		[maxRight],
	)

	const closePress = usePressable({ onPress: () => closeRef.current() })

	const fgRef = useBoundRef(translation, applyTranslateX)
	const fgOpacityRef = useBoundRef(fgOpacity, applyOpacity)
	const overlayRef = useBoundRef(translation, applyTranslateX)
	const closeOverlayRef = useBoundRef(translation, applyTranslateX)
	const leftSingleRef = useBoundRef(translation, applyLeftOpacity)
	const leftMenuRef = useBoundRef(translation, applyLeftOpacity)
	const rightSingleRef = useBoundRef(translation, applyRightOpacity)
	const rightMenuRef = useBoundRef(translation, applyRightOpacity)

	if (disabled) return <>{children}</>

	const hasLeftMenu = !!leftActions && leftActions.length > 0
	const hasRightMenu = !!rightActions && rightActions.length > 0

	return (
		<View
			layout={{ position: 'relative', overflow: 'hidden', flex: 1 }}
			gestureRecognizers={panRecognizers}>
			{leftAction && !leftActions && (
				<View ref={leftSingleRef} layout={FILL} isUserInteractionEnabled={false}>
					<View
						className={backgroundColorClass[leftAction.color]}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							paddingLeft: getTokenValue('3'),
						}}>
						<Icon name={leftAction.icon} color='background' size={ICON_SIZE} />
					</View>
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
						className='bg-background'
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
					<View
						className={backgroundColorClass[rightAction.color]}
						layout={{
							flex: 1,
							flexDirection: 'row',
							alignItems: 'center',
							justifyContent: 'flex-end',
							paddingRight: getTokenValue('3'),
						}}>
						<Icon name={rightAction.icon} color='background' size={ICON_SIZE} />
					</View>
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
						className='bg-background'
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

			<SwipeableRowProvider
				value={{
					tx: translation,
					menuOpenSV,
					leftWidth: measuredLeftWidth,
					rightWidth: Math.abs(measuredRightWidth),
				}}>
				<View
					ref={(view) => {
						fgRef(view)
						fgOpacityRef(view)
					}}
					isUserInteractionEnabled={!isMenuOpen}
					accessible={false}>
					{children}
				</View>
			</SwipeableRowProvider>

			<View
				ref={overlayRef}
				layout={{
					position: 'absolute',
					left: 0,
					top: 0,
					bottom: 0,
					right: isMenuOpen ? 0 : TRAILING_CONTROL_WIDTH,
				}}
				gestureRecognizers={pressRecognizers}
			/>

			<View ref={closeOverlayRef} layout={FILL} isUserInteractionEnabled={isMenuOpen}>
				<View
					layout={{ flex: 1 }}
					isUserInteractionEnabled={isMenuOpen}
					gestureRecognizers={closePress}
				/>
			</View>
		</View>
	)
}
