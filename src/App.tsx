import { useEffect, useState } from 'react'
import { queryClient } from './api/client'
import PersistQueryClientProvider from './providers/PersistQueryClient'
import ErrorBoundary from './components/ErrorBoundary'
import configureJellifyToasts from './configs/styling/toast'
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
import { DownloadProgressProvider } from './providers/DownloadProgress'
import { DisplayProvider } from './providers/Display/display-provider'
import { ThemeProvider } from './theme'
import useImageMemoryWarning from './hooks/use-image-memory-warning'

export function App() {
	useOtaUpdate()
	useImageMemoryWarning()
	useEffect(() => configureJellifyToasts(), [])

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
								<DownloadProgressProvider>
									<Root />
									<PlayerScreen />
									<MultipleArtistsSheet />
									<ContextSheet />
									<AddToPlaylistSheet />
									<AudioSpecsSheet />
								</DownloadProgressProvider>
							</StorageProvider>
						</DisplayProvider>
					</WindowSafeAreaProvider>
				</ThemeProvider>
			</PersistQueryClientProvider>
		</ErrorBoundary>
	)
}
