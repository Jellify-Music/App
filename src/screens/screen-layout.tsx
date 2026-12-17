import type { ReactElement, ReactNode } from 'react'
import { useTheme } from '@react-navigation/core'
import { View } from 'nitro-ui-renderer'
import type { StackNavigationOptions } from 'nitro-ui-navigation'
import InternetConnectionWatcher from '../components/Network/internetConnectionWatcher'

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

/**
 * {@link stackScreenLayout} with the network banner just beneath the header, for the stacks in the
 * tabs: the tab bar floats over the bottom of their content. The content starts below the header on
 * both platforms, so the banner pushes it down as it opens. Sheets go without it, and a screen
 * without a header places it itself, below whatever it shows at its top.
 */
export function tabStackScreenLayout({
	children,
	options,
}: {
	children: ReactNode
	options: StackNavigationOptions
}): ReactElement {
	const showsBanner = (options.presentation ?? 'card') === 'card' && options.headerShown !== false
	return (
		<ScreenBackground>
			{showsBanner ? <InternetConnectionWatcher /> : null}
			{children}
		</ScreenBackground>
	)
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
