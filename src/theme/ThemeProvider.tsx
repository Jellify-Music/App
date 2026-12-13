import type { ReactNode } from 'react'
import { DorishaProvider } from 'dorisha/theme'
import dorisha from '../dorisha'

export { useTheme, useThemeName } from 'dorisha/theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
	return <DorishaProvider config={dorisha}>{children}</DorishaProvider>
}
