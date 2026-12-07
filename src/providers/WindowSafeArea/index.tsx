import { createContext, useContext, type ReactNode } from 'react'
import { Platform } from 'nitro-ui-core'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { canUseFormSheet } from '../../utils/navigating/form-sheet'

type Insets = ReturnType<typeof useSafeAreaInsets>

const WindowSafeAreaContext = createContext<Insets | undefined>(undefined)

const sheetClearsNavigationBar = Platform.OS === 'android' && canUseFormSheet

/** The app root's safe area, which upstream's `useSafeAreaInsets` returns on every screen; nitro's hook returns the insets of the screen it's called in. */
export function WindowSafeAreaProvider({ children }: { children: ReactNode }) {
	const insets = useSafeAreaInsets()
	return <WindowSafeAreaContext value={insets}>{children}</WindowSafeAreaContext>
}

export function useWindowSafeAreaInsets(): Insets {
	const window = useContext(WindowSafeAreaContext)
	const own = useSafeAreaInsets()
	return window ?? own
}

/**
 * The window's bottom inset as padding for content in a `bottomSheetOptions` sheet. On Android 15+ it is 0:
 * Material pads its sheet above the navigation bar, where react-native-screens leaves that to the content.
 */
export function useSheetBottomInset(): number {
	const { bottom } = useWindowSafeAreaInsets()
	return sheetClearsNavigationBar ? 0 : bottom
}

/**
 * The padding upstream's `SafeAreaView` adds in a `bottomSheetOptions` sheet: on Android the window's insets
 * (its provider's), on iOS the sheet's own, which stops above the home indicator.
 */
export function useSheetSafeAreaViewInsets(): Insets {
	const window = useWindowSafeAreaInsets()
	const own = useSafeAreaInsets()
	const bottom = useSheetBottomInset()
	return Platform.OS === 'android' ? { ...window, bottom } : { ...own, bottom: 0 }
}
