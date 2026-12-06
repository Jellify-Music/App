import { useEffect, useMemo } from 'react'
import { CommonActions, type NavigationProp, type ParamListBase } from '@react-navigation/core'
import { Platform } from 'nitro-ui-core'
import type { TabBarProps } from 'nitro-ui-navigation'
import { TapGestureRecognizer, Text, useSafeAreaInsets, View } from 'nitro-ui-renderer'
import FigtreeBold from '../../../assets/fonts/Figtree-Bold.otf'

const TABBAR_HEIGHT_UIKIT = 49
const ICON_SIZE_WIDE = 31
const ICON_SIZE_TALL = 28
const ICON_SIZE_ROUND = 25
const HAIRLINE_SCALE = 1 / 3

export type BottomTabBarProps = TabBarProps & {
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
	backgroundColor,
	borderColor,
	activeTintColor,
	inactiveTintColor,
}: BottomTabBarProps) {
	const insets = useSafeAreaInsets()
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
			style={{ background: backgroundColor }}
			layout={{
				height: TABBAR_HEIGHT_UIKIT + insets.bottom,
				paddingBottom: insets.bottom,
				paddingHorizontal: Math.max(insets.left, insets.right),
			}}>
			<View
				style={{
					background: borderColor,
					scaleY: HAIRLINE_SCALE,
					translateY: -HAIRLINE_SCALE,
				}}
				layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }}
			/>
			<View layout={{ flex: 1, flexDirection: 'row' }}>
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
	color,
	onPress,
}: {
	title: string
	accessibilityLabel: string | undefined
	icon: TabBarProps['descriptors'][string]['options']['tabBarIcon']
	testID: string | undefined
	focused: boolean
	color: string
	onPress: () => void
}) {
	const gestures = useMemo(() => {
		const tap = new TapGestureRecognizer()
		tap.onTap = onPress
		return [tap]
	}, [onPress])

	return (
		<View
			testID={testID}
			accessibilityLabel={accessibilityLabel}
			gestureRecognizers={gestures}
			layout={{ flex: 1, alignItems: 'center', justifyContent: 'flex-start', padding: 5 }}>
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
				fontSize={10}
				color={color}
				textAlign='center'
				numberOfLines={1}>
				{title}
			</Text>
		</View>
	)
}
