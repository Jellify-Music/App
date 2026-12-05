import { createContext, useContext, type ReactNode } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'

type Insets = ReturnType<typeof useSafeAreaInsets>

const WindowSafeAreaContext = createContext<Insets | undefined>(undefined)

/** The app root's safe area: iOS floats a sheet clear of the screen edges, so inside one `useSafeAreaInsets` is 0. */
export function WindowSafeAreaProvider({ children }: { children: ReactNode }) {
	const insets = useSafeAreaInsets()
	return <WindowSafeAreaContext value={insets}>{children}</WindowSafeAreaContext>
}

export function useWindowSafeAreaInsets(): Insets {
	const window = useContext(WindowSafeAreaContext)
	const own = useSafeAreaInsets()
	return window ?? own
}
