import { useMemo, useState } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './api/client'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastHost } from './components/Toast'
import JellifyToastConfig from './configs/styling/toast'
import Root from './screens'
import { WindowTopInsetProvider } from './providers/Login/window-top-inset'
import { setThemeSettingsSource, ThemeProvider, useTheme } from './theme'
import { useColorPresetSetting, useThemeSetting } from './stores/settings/app'

setThemeSettingsSource({ useThemeSetting, useColorPresetSetting })

function Toasts() {
	const theme = useTheme()
	const { top } = useSafeAreaInsets()
	const config = useMemo(() => JellifyToastConfig(theme), [theme])
	return <ToastHost topOffset={top} config={config} />
}

export function App() {
	const [reloader, setReloader] = useState(0)

	const handleRetry = () => setReloader((r) => r + 1)

	return (
		<ErrorBoundary reloader={reloader} onRetry={handleRetry}>
			<QueryClientProvider client={queryClient}>
				<ThemeProvider>
					<WindowTopInsetProvider>
						<Root />
					</WindowTopInsetProvider>
					<Toasts />
				</ThemeProvider>
			</QueryClientProvider>
		</ErrorBoundary>
	)
}
