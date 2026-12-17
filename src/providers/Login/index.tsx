import type { ReactNode } from 'react'
import { View, useKeyboardInset, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useWindowSafeAreaInsets } from '../WindowSafeArea'

interface LoginContainerProps {
	children: ReactNode
}

export function LoginContainer({ children }: LoginContainerProps) {
	const { right, bottom, left } = useSafeAreaInsets()

	const { top } = useWindowSafeAreaInsets()

	const keyboard = useKeyboardInset()

	return (
		<View
			layout={{
				flex: 1,
				paddingTop: top,
				paddingRight: right,
				paddingBottom: bottom,
				paddingLeft: left,
			}}>
			<View layout={{ flex: 1, marginBottom: keyboard + Math.min(keyboard, bottom) }}>
				{children}
			</View>
		</View>
	)
}
