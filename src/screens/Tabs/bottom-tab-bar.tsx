import { useEffect } from 'react'
import { getDisplayScaleSync } from 'app-deviceinfo'
import { CommonActions, type NavigationProp, type ParamListBase } from '@react-navigation/core'
import { Platform } from 'nitro-ui-core'
import type { TabBarProps } from 'nitro-ui-navigation'
import {
	processColor,
	TapGestureRecognizer,
	Text,
	useSafeAreaInsets,
	View,
} from 'nitro-ui-renderer'
import { useFrameSize } from '../../hooks/use-frame-size'
import FigtreeBold from '../../../assets/fonts/Figtree-Bold.otf'

const TABBAR_HEIGHT_UIKIT = 49
const ICON_SIZE_WIDE = 31
const ICON_SIZE_TALL = 28
const ICON_SIZE_ROUND = 25
const DEFAULT_MAX_TAB_ITEM_WIDTH = 125
const TABLET_WIDTH = 768
const displayScale = getDisplayScaleSync()
const HAIRLINE_PIXELS = Math.round(0.4 * displayScale) || 1
const HAIRLINE_WIDTH = HAIRLINE_PIXELS / displayScale
const ELEVATION = Platform.select({ ios: {}, android: { translateZ: 8 } })
/** React Native's Android border strokes 1 px centred on the bar's top edge (`width / 2` is 0). */
const HAIRLINE_STRADDLES_EDGE = Platform.OS === 'android' && HAIRLINE_PIXELS === 1

function halfCovered(color: string) {
	const rgba = processColor(color)
	const alpha = rgba % 256
	return rgba - alpha + Math.ceil(alpha / 2)
}

/** `shouldUseHorizontalLabels` of React Navigation's bottom tab bar, without a `tabBarLabelPosition`. */
export function usesHorizontalLabels(width: number, height: number, tabCount: number) {
	if (width >= TABLET_WIDTH) return tabCount * DEFAULT_MAX_TAB_ITEM_WIDTH <= width
	return width > height
}

export type BottomTabBarProps = TabBarProps & {
	testID?: string
	backgroundColor: string
	borderColor: string
	activeTintColor: string
	inactiveTintColor: string
}

/**
 * React Navigation's JS bottom tab bar (`@react-navigation/bottom-tabs` 7, UIKit variant), which
 * upstream draws instead of a native one.
 */
export default function BottomTabBar({
	state,
	descriptors,
	navigation,
	testID,
	backgroundColor,
	borderColor,
	activeTintColor,
	inactiveTintColor,
}: BottomTabBarProps) {
	const insets = useSafeAreaInsets()
	const { width, height } = useFrameSize()
	const horizontal = usesHorizontalLabels(width, height, state.routes.length)
	const hairlineColor = HAIRLINE_STRADDLES_EDGE ? halfCovered(borderColor) : borderColor
	const firstRoute = state.routes[0]

	useEffect(() => {
		const parent = navigation.getParent<NavigationProp<ParamListBase> | undefined>()
		if (parent === undefined || firstRoute === undefined) return
		const onAndroidBackPress =
			state.index !== 0
				? () => navigation.navigate(firstRoute.name)
				: parent.canGoBack()
					? () => parent.goBack()
					: undefined
		parent.setOptions({ onAndroidBackPress })
	}, [navigation, state.index, firstRoute])

	return (
		<View
			testID={testID}
			style={{ background: backgroundColor, ...ELEVATION }}
			layout={{
				height: TABBAR_HEIGHT_UIKIT + insets.bottom,
				paddingBottom: insets.bottom,
			}}>
			{HAIRLINE_STRADDLES_EDGE ? (
				<View
					style={{ background: hairlineColor }}
					layout={{
						position: 'absolute',
						top: -HAIRLINE_WIDTH,
						left: 0,
						right: 0,
						height: HAIRLINE_WIDTH,
					}}
				/>
			) : null}
			<View style={{ background: hairlineColor }} layout={{ height: HAIRLINE_WIDTH }} />
			<View
				layout={{
					flex: 1,
					flexDirection: 'row',
					paddingHorizontal: Math.max(insets.left, insets.right),
				}}>
				{state.routes.map((route, index) => {
					const descriptor = descriptors[route.key]
					if (descriptor === undefined) return null
					return (
						<BottomTabItem
							key={route.key}
							title={descriptor.options.title ?? route.name}
							accessibilityLabel={Platform.select({
								ios: `${descriptor.options.title ?? route.name}, tab, ${index + 1} of ${state.routes.length}`,
								android: undefined,
							})}
							icon={descriptor.options.tabBarIcon}
							testID={descriptor.options.tabBarButtonTestID}
							focused={index === state.index}
							horizontal={horizontal}
							color={index === state.index ? activeTintColor : inactiveTintColor}
							onPress={() => {
								const focused = index === state.index
								const event = navigation.emit({
									type: 'tabPress',
									target: route.key,
									canPreventDefault: true,
								})
								if (!focused && !event.defaultPrevented) {
									navigation.dispatch({
										...CommonActions.navigate(route.name, route.params),
										target: state.key,
									})
								}
							}}
						/>
					)
				})}
			</View>
		</View>
	)
}

function BottomTabItem({
	title,
	accessibilityLabel,
	icon,
	testID,
	focused,
	horizontal,
	color,
	onPress,
}: {
	title: string
	accessibilityLabel: string | undefined
	icon: TabBarProps['descriptors'][string]['options']['tabBarIcon']
	testID: string | undefined
	focused: boolean
	horizontal: boolean
	color: string
	onPress: () => void
}) {
	const tap = new TapGestureRecognizer()
	tap.onTap = onPress
	const gestures = [tap]

	return (
		<View
			testID={testID}
			accessibilityLabel={accessibilityLabel}
			gestureRecognizers={gestures}
			layout={{
				flex: 1,
				flexDirection: horizontal ? 'row' : 'column',
				alignItems: 'center',
				justifyContent: horizontal ? 'center' : 'flex-start',
				padding: 5,
			}}>
			<View
				layout={{
					width: ICON_SIZE_WIDE,
					height: ICON_SIZE_TALL,
					alignItems: 'center',
					justifyContent: 'center',
				}}>
				{typeof icon === 'function'
					? icon({ focused, color, size: ICON_SIZE_ROUND })
					: null}
			</View>
			<Text
				font={FigtreeBold}
				fontSize={horizontal ? 13 : 10}
				lineHeight={horizontal ? 24 : undefined}
				layout={horizontal ? { marginLeft: 5, marginRight: 12 } : undefined}
				color={color}
				textAlign='center'
				numberOfLines={1}>
				{title}
			</Text>
		</View>
	)
}
