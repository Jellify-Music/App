import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import ContextSheet from '../../Context'
import { closeContextSheet, openContextSheet } from '../../../stores/context'
import useJellifyStore from '../../../stores/auth'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { hasPress, recordPresses, stopRecordingPresses } from '../../../__tests__/support/press'

const label = (key: string): string => i18n.t(`context.${key}` as 'context.goTo')

async function renderSheet() {
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<ThemeProvider>
				<View layout={{ width: 400, height: 800 }}>
					<ContextSheet />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

beforeEach(() => {
	const { setServer, setUser } = useJellifyStore.getState()
	setServer({
		url: 'https://jellyfin.jellify.app',
		address: 'jellyfin.jellify.app',
		publicSystemInfo: {},
	})
	setUser({ id: 'u1', name: 'jerry', accessToken: 'tok' })
	recordPresses()
})

afterEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined })
	closeContextSheet()
	stopRecordingPresses()
})

describe('Context sheet rows', () => {
	it('renders nothing until opened', async () => {
		await renderSheet()
		expect(hasPress(label('addToFavorites'))).toBe(false)
	})

	it('shows the track rows', async () => {
		await renderSheet()
		openContextSheet({ item: { Id: 'track', Type: BaseItemKind.Audio, Name: 'Track' } })
		await waitFor(() => expect(hasPress(label('addToFavorites'))).toBe(true))
		for (const key of ['playNext', 'playLater', 'addToPlaylist', 'download', 'goToMix'])
			expect(hasPress(label(key))).toBe(true)
		expect(hasPress(label('removeFromPlaylist'))).toBe(false)
		expect(hasPress(label('deletePlaylist'))).toBe(false)
		expect(hasPress(label('openAudioSpecs'))).toBe(false)
	})

	it('adds Remove from Playlist for a track opened from a playlist', async () => {
		await renderSheet()
		openContextSheet({
			item: { Id: 'track', Type: BaseItemKind.Audio, Name: 'Track' },
			playlist: { Id: 'playlist', Type: BaseItemKind.Playlist },
		})
		await waitFor(() => expect(hasPress(label('removeFromPlaylist'))).toBe(true))
	})

	it('shows only favourite and mix rows for an artist', async () => {
		await renderSheet()
		openContextSheet({ item: { Id: 'artist', Type: BaseItemKind.MusicArtist, Name: 'Artist' } })
		await waitFor(() => expect(hasPress(label('goToMix'))).toBe(true))
		expect(hasPress(label('playNext'))).toBe(false)
		expect(hasPress(label('addToPlaylist'))).toBe(false)
		expect(hasPress(label('download'))).toBe(false)
	})

	it('shows Delete Playlist for a deletable playlist', async () => {
		await renderSheet()
		openContextSheet({
			item: {
				Id: 'playlist',
				Type: BaseItemKind.Playlist,
				Name: 'Playlist',
				CanDelete: true,
			},
		})
		await waitFor(() => expect(hasPress(label('deletePlaylist'))).toBe(true))
		expect(hasPress(label('goToMix'))).toBe(false)
	})

	it('hides Delete Playlist for a playlist that cannot be deleted', async () => {
		await renderSheet()
		openContextSheet({
			item: {
				Id: 'playlist',
				Type: BaseItemKind.Playlist,
				Name: 'Playlist',
				CanDelete: false,
			},
		})
		await waitFor(() => expect(hasPress(label('addToFavorites'))).toBe(true))
		expect(hasPress(label('deletePlaylist'))).toBe(false)
	})
})
