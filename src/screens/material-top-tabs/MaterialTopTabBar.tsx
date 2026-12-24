import { useInsertionEffect, useRef, useState, type ReactNode } from 'react'
import { useTheme } from '@react-navigation/core'
import { Platform } from 'nitro-ui-core'
import {
	AnimationCurve,
	GestureRecognizerState,
	LongPressGestureRecognizer,
	Text,
	View,
	type ViewSpec,
} from 'nitro-ui-renderer'
import {
	applyOpacity,
	useBoundRef,
	type AnimatedValue,
} from '../../components/Global/utils/Animated'
import {
	DEFAULT_PRESS_OPACITY,
	PRESS_IN_MS,
	PRESS_OUT_MS,
	activeOpacity,
	inactiveOpacity,
	resolveIndicator,
} from './pager-math'
import { resolveFigtreeFamily } from './fonts'
import { useFontFamily } from 'dorisha/theme'
import type { MaterialTopTabBarProps, MaterialTopTabNavigationOptions } from './types'
import { supportedShadow } from '../../utils/shadows'
import { guarded } from '../../utils/logging/globalErrorHandler'

const LABEL_FONT_SIZE = 14
const LABEL_MARGIN = 4
const ITEM_PADDING = 10
const ITEM_MIN_HEIGHT = 48
const HAIRLINE = 1 / 3
const SHADOW_OPACITY = 0.1
const INACTIVE_ALPHA = 0.5
const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const
const SHADOW = Platform.select({
	ios: {
		boxShadow: supportedShadow([
			{
				offsetX: 0,
				offsetY: HAIRLINE,
				blurRadius: HAIRLINE,
				color: `rgba(0, 0, 0, ${SHADOW_OPACITY})`,
			},
		]),
	},
	android: { translateZ: 4 },
})

type TabItemProps = {
	index: number
	count: number
	position: AnimatedValue
	text: string
	testID: string | undefined
	accessibilityLabel: string | undefined
	showLabel: boolean
	renderLabel: ((focused: boolean, color: string) => ReactNode) | undefined
	activeColor: string
	inactiveColor: string
	inactiveFade: number
	fontSize: number
	fontFamily: string | undefined
	pressOpacity: number
	onPress: () => void
}

function usePressFeedback(pressOpacity: number, onPress: () => void) {
	const latest = useRef(onPress)
	useInsertionEffect(() => {
		latest.current = onPress
	})
	const press = guarded(new LongPressGestureRecognizer())
	press.minimumPressDuration = 0
	press.onLongPress = ({ state }, view) => {
		const began = state === GestureRecognizerState.Began
		const ended = state === GestureRecognizerState.Ended
		const cancelled = state === GestureRecognizerState.Cancelled
		if (!began && !ended && !cancelled) return
		if (Platform.OS === 'ios') {
			const duration = (began ? PRESS_IN_MS : PRESS_OUT_MS) / 1000
			view.animate(duration, AnimationCurve.EaseInOut, () => {
				view.opacity = began ? pressOpacity : 1
			}).startAnimation()
		}
		if (ended) latest.current()
	}
	return [press]
}

function TabItem({
	index,
	count,
	position,
	text,
	testID,
	accessibilityLabel,
	showLabel,
	renderLabel,
	activeColor,
	inactiveColor,
	inactiveFade,
	fontSize,
	fontFamily,
	pressOpacity,
	onPress,
}: TabItemProps) {
	const gestures = usePressFeedback(pressOpacity, onPress)
	const font = resolveFigtreeFamily(fontFamily, useFontFamily())
	const applyActive = (view: ViewSpec, value: number) =>
		applyOpacity(view, activeOpacity(value, index, count))
	const applyInactive = (view: ViewSpec, value: number) =>
		applyOpacity(view, inactiveOpacity(value, index, count) * inactiveFade)
	const activeRef = useBoundRef(position, applyActive)
	const inactiveRef = useBoundRef(position, applyInactive)

	const label = (focused: boolean) => {
		const color = focused ? activeColor : inactiveColor
		return renderLabel === undefined ? (
			<Text
				{...(font === undefined ? {} : { font })}
				fontSize={fontSize}
				color={color}
				textAlign='center'
				layout={{ margin: LABEL_MARGIN }}>
				{text}
			</Text>
		) : (
			renderLabel(focused, color)
		)
	}

	return (
		<View
			testID={testID}
			accessible
			accessibilityLabel={accessibilityLabel ?? text}
			gestureRecognizers={gestures}
			layout={{ flex: 1 }}>
			<View
				layout={{
					flex: 1,
					alignItems: 'center',
					justifyContent: 'center',
					padding: ITEM_PADDING,
					minHeight: ITEM_MIN_HEIGHT,
				}}
				isUserInteractionEnabled={false}>
				{showLabel ? (
					// Android lays Text out 1px narrower than measured and clips the last letter: #277
					<View layout={{ alignSelf: 'stretch' }}>
						<View ref={inactiveRef}>{label(false)}</View>
						<View ref={activeRef} layout={FILL}>
							{label(true)}
						</View>
					</View>
				) : null}
			</View>
		</View>
	)
}

export type TopTabRoute = {
	key: string
	name: string
	options: MaterialTopTabNavigationOptions
}

/** The top tab bar itself, for screens that switch their content without a tab navigator. */
export function TopTabBar({
	routes,
	index: selected,
	position,
	onPress,
	tabWidth,
	testID,
}: {
	routes: TopTabRoute[]
	index: number
	position: AnimatedValue
	onPress: (route: TopTabRoute, focused: boolean) => void
	/** Gives every tab this width, instead of an equal share of the bar. */
	tabWidth?: number
	testID?: string
}) {
	const { colors } = useTheme()
	const count = routes.length
	const focusedOptions = routes[selected]?.options ?? {}
	const activeColor = focusedOptions.tabBarActiveTintColor ?? colors.text
	const explicitInactive = focusedOptions.tabBarInactiveTintColor
	const inactiveColor = explicitInactive ?? activeColor
	const inactiveFade = explicitInactive === undefined ? INACTIVE_ALPHA : 1
	const indicator = resolveIndicator(focusedOptions.tabBarIndicatorStyle, colors.primary)
	const [initialIndex] = useState(selected)

	const applyIndicator = (view: ViewSpec, value: number) =>
		view.setTranslation((value - initialIndex) * view.getFrame().width, 0, 0)
	const indicatorRef = useBoundRef(position, applyIndicator)

	return (
		<View
			testID={testID}
			style={{
				background: focusedOptions.tabBarStyle?.backgroundColor ?? colors.card,
				...SHADOW,
			}}
			{...(tabWidth === undefined ? {} : { layout: { width: tabWidth * count } })}>
			<View layout={FILL} isUserInteractionEnabled={false}>
				<View
					ref={indicatorRef}
					style={{ background: indicator.color }}
					layout={{
						position: 'absolute',
						bottom: 0,
						left: `${(100 / count) * initialIndex}%`,
						width: `${100 / count}%`,
						height: indicator.height,
					}}
				/>
			</View>
			<View layout={{ flexDirection: 'row' }}>
				{routes.map((route, index) => {
					const { options } = route
					const focused = selected === index
					const labelOption = options.tabBarLabel
					const text =
						typeof labelOption === 'string'
							? labelOption
							: (options.title ?? route.name)
					return (
						<TabItem
							key={route.key}
							index={index}
							count={count}
							position={position}
							text={text}
							testID={options.tabBarButtonTestID}
							accessibilityLabel={options.tabBarAccessibilityLabel}
							showLabel={options.tabBarShowLabel !== false}
							renderLabel={
								typeof labelOption === 'function'
									? (isFocused, color) =>
											labelOption({
												focused: isFocused,
												color,
												children: options.title ?? route.name,
											})
									: undefined
							}
							activeColor={activeColor}
							inactiveColor={inactiveColor}
							inactiveFade={inactiveFade}
							fontSize={options.tabBarLabelStyle?.fontSize ?? LABEL_FONT_SIZE}
							fontFamily={options.tabBarLabelStyle?.fontFamily}
							pressOpacity={
								focusedOptions.tabBarPressOpacity ?? DEFAULT_PRESS_OPACITY
							}
							onPress={() => onPress(route, focused)}
						/>
					)
				})}
			</View>
		</View>
	)
}

export function MaterialTopTabBar({
	state,
	navigation,
	descriptors,
	position,
	jumpTo,
	testID,
}: MaterialTopTabBarProps & { testID?: string }) {
	const routes = state.routes.map((route) => ({
		key: route.key,
		name: route.name,
		options: descriptors[route.key]?.options ?? {},
	}))

	return (
		<TopTabBar
			routes={routes}
			index={state.index}
			position={position}
			testID={testID}
			onPress={(route, focused) => {
				const event = navigation.emit({
					type: 'tabPress',
					target: route.key,
					canPreventDefault: true,
					data: { behavior: { scrollToTop: focused, popToTop: focused } },
				})
				if (!event.defaultPrevented) jumpTo(route.key)
			}}
		/>
	)
}
