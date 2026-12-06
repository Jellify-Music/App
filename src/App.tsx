import { useMemo, useState } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { queryClient } from './api/client'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastHost } from './components/Toast'
import JellifyToastConfig from './configs/styling/toast'
import QueryPersistenceConfig from './configs/querying/persistence.config'
import { useOtaUpdate } from './hooks/ota'
import Root from './screens'
import PlayerScreen from './components/Player'
import MultipleArtistsSheet from './components/Context/multiple-artists'
import ContextSheet from './components/Context'
import AddToPlaylistSheet from './components/AddToPlaylist'
import AudioSpecsSheet from './components/AudioSpecs'
import { WindowSafeAreaProvider } from './providers/WindowSafeArea'
import { StorageProvider } from './providers/Storage'
import { DisplayProvider } from './providers/Display/display-provider'
import { setThemeSettingsSource, ThemeProvider, useTheme } from './theme'
import useImageMemoryWarning from './hooks/use-image-memory-warning'
import { useColorPresetSetting, useThemeSetting } from './stores/settings/app'

setThemeSettingsSource({ useThemeSetting, useColorPresetSetting })

function Toasts() {
	const theme = useTheme()
	const { top } = useSafeAreaInsets()
	const config = useMemo(() => JellifyToastConfig(theme), [theme])
	return <ToastHost topOffset={top} config={config} />
}

export function App() {
	useOtaUpdate()
	useImageMemoryWarning()

	const [reloader, setReloader] = useState(0)

	const handleRetry = () => setReloader((r) => r + 1)

	return (
		<ErrorBoundary reloader={reloader} onRetry={handleRetry}>
			<PersistQueryClientProvider
				client={queryClient}
				persistOptions={QueryPersistenceConfig}>
				<ThemeProvider>
					<WindowSafeAreaProvider>
						<DisplayProvider>
							<StorageProvider>
								<Root />
								<PlayerScreen />
								<MultipleArtistsSheet />
								<ContextSheet />
								<AddToPlaylistSheet />
								<AudioSpecsSheet />
							</StorageProvider>
						</DisplayProvider>
					</WindowSafeAreaProvider>
					<Toasts />
				</ThemeProvider>
			</PersistQueryClientProvider>
		</ErrorBoundary>
	)
}
