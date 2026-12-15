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

/** How far a native sheet's background reaches past its content, into the inset iOS adds below it. */
const SHEET_BACKGROUND_BLEED = 200

/**
 * Paints a native sheet in the theme's background colour, including the home indicator inset iOS
 * adds below a sheet sized to its content.
 */
export function sheetScreenLayout({ children }: { children: ReactNode }): ReactElement {
	return <SheetBackground>{children}</SheetBackground>
}

function SheetBackground({ children }: { children: ReactNode }) {
	const { colors } = useTheme()
	return (
		<View layout={{ flexGrow: 1 }}>
			<View
				style={{ background: colors.background }}
				layout={{
					position: 'absolute',
					top: 0,
					left: 0,
					right: 0,
					bottom: -SHEET_BACKGROUND_BLEED,
				}}
			/>
			{children}
		</View>
	)
}
