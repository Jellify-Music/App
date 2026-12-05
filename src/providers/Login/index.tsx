import type { ReactNode } from 'react'
import { useWindowTopInset } from './window-top-inset'
import { View, useKeyboardInset, useSafeAreaInsets } from 'nitro-ui-renderer'

interface LoginContainerProps {
	children: ReactNode
}

export function LoginContainer({ children }: LoginContainerProps) {
	const { top, right, bottom, left } = useSafeAreaInsets()

	const windowTop = useWindowTopInset()

	const keyboard = useKeyboardInset()

	return (
		<View
			layout={{
				flex: 1,
				paddingTop: windowTop ?? top,
				paddingRight: right,
				paddingBottom: bottom,
				paddingLeft: left,
			}}>
			<View layout={{ flex: 1, marginBottom: keyboard }}>{children}</View>
		</View>
	)
}
