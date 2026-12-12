import { useEffect, useRef, type ComponentType } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'

const SHIFT_DISTANCE = 50
export const SHIFT_SECONDS = 0.06

type ShiftScreenProps = {
	navigation: {
		isFocused: () => boolean
		addListener: (event: 'focus', callback: () => void) => () => void
		getState: () => { key: string; routeNames: string[] }
	}
	route: { name: string }
}

const previousIndexByTabs = new Map<string, number>()

export function resetShiftTransition() {
	previousIndexByTabs.clear()
}

// Deliberately shorter than upstream's 150 ms ease-in-out fade, for speed.
// Only the incoming screen animates: https://github.com/Jellify-Music/Re-Jellify/issues/240
/** React Navigation's `shift` tab animation for the screen that becomes focused. */
export function withShiftTransition(Screen: ComponentType<ShiftScreenProps>) {
	return function ShiftScreen(props: ShiftScreenProps) {
		const { navigation, route } = props
		const view = useRef<ViewRef | null>(null)

		useEffect(() => {
			const shift = () => {
				const { key, routeNames } = navigation.getState()
				const index = routeNames.indexOf(route.name)
				const from = previousIndexByTabs.get(key)
				previousIndexByTabs.set(key, index)
				const node = view.current
				if (node === null || from === undefined || from === index) return
				node.opacity = 0
				node.setTranslation(index > from ? SHIFT_DISTANCE : -SHIFT_DISTANCE, 0, 0)
				node.animate(SHIFT_SECONDS, AnimationCurve.EaseOut, () => {
					node.opacity = 1
					node.setTranslation(0, 0, 0)
				}).startAnimation()
			}
			if (navigation.isFocused()) shift()
			return navigation.addListener('focus', shift)
		}, [navigation, route.name])

		return (
			<View
				ref={(node) => {
					view.current = node
				}}
				layout={{ flexGrow: 1 }}>
				<Screen {...props} />
			</View>
		)
	}
}
