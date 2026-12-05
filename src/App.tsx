import { useMemo, useState } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { queryClient } from './api/client'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastHost } from './components/Toast'
import JellifyToastConfig from './configs/styling/toast'
import QueryPersistenceConfig from './configs/querying/persistence.config'
import Root from './screens'
import { WindowSafeAreaProvider } from './providers/WindowSafeArea'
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
			<PersistQueryClientProvider
				client={queryClient}
				persistOptions={QueryPersistenceConfig}>
				<ThemeProvider>
					<WindowSafeAreaProvider>
						<Root />
					</WindowSafeAreaProvider>
					<Toasts />
				</ThemeProvider>
			</PersistQueryClientProvider>
		</ErrorBoundary>
	)
}
