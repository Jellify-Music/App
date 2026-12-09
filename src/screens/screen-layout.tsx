import type { ReactElement, ReactNode } from 'react'
import { useTheme } from '@react-navigation/core'
import { View } from 'nitro-ui-renderer'

function ScreenBackground({ children }: { children: ReactNode }) {
	const { colors } = useTheme()
	return (
		<View style={{ background: colors.background }} layout={{ flexGrow: 1 }}>
			{children}
		</View>
	)
}

/** Paints the screen in the theme's background colour, as React Navigation's stack does. */
export function stackScreenLayout({ children }: { children: ReactNode }): ReactElement {
	return <ScreenBackground>{children}</ScreenBackground>
}
