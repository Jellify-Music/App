import { createContext, useContext, type ReactNode } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'

const WindowTopInsetContext = createContext<number | undefined>(undefined)

export function WindowTopInsetProvider({ children }: { children: ReactNode }) {
	const { top } = useSafeAreaInsets()
	return <WindowTopInsetContext.Provider value={top}>{children}</WindowTopInsetContext.Provider>
}

export const useWindowTopInset = () => useContext(WindowTopInsetContext)
