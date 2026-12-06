import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PlayerQueue, TrackPlayer, type TrackItem } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View } from 'nitro-ui-renderer'
import PlayerScreen from '../../Player'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { loadNewQueue } from '../../../player/queuing'
import useJellifyStore from '../../../stores/auth'
import usePlayerStore from '../../../stores/player'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasTestID,
	hasText,
	pressTestID,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const makeTrack = (n: number) =>
	({
		id: `t${n}`,
		title: `Title ${n}`,
		artist: 'Artist',
		album: 'Album',
		duration: 200,
		url: `https://jellyfin.jellify.app/Audio/t${n}/stream`,
		artwork: '',
		extraPayload: {
			item: JSON.stringify({ Id: `t${n}`, AlbumId: 'album', Name: `Title ${n}` }),
			sessionId: 's',
			mediaSourceInfo: '{}',
		},
	}) as unknown as TrackItem

const tracks = [0, 1, 2, 3].map(makeTrack)

async function renderPlayer() {
	await render(
		<QueryClientProvider client={new QueryClient()}>
			<ThemeProvider>
				<View layout={{ width: 400, height: 800 }}>
					<PlayerScreen />
				</View>
			</ThemeProvider>
		</QueryClientProvider>,
	)
}

beforeEach(() => {
	useJellifyStore.setState({
		server: { url: 'http://127.0.0.1:8096', address: '127.0.0.1:8096' },
		user: { id: 'user', name: 'demo', accessToken: 'token' },
		library: undefined,
	})
	usePlayerQueueStore.setState({ queue: tracks, currentIndex: 1, queueRef: 'Recently Played' })
	usePlayerStore.getState().setPlayerOpen(false)
	recordPresses()
})

afterEach(async () => {
	await TrackPlayer.pause()
	const playlist = PlayerQueue.getCurrentPlaylistId()
	if (playlist) await PlayerQueue.deletePlaylist(playlist).catch(() => undefined)
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	await useJellifyStore.persist.rehydrate()
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined, queueRef: undefined })
	usePlayerStore.getState().setPlayerOpen(false)
	stopRecordingPresses()
})

describe('Queue page', () => {
	it('shows the header and a row per queued track', async () => {
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasText(i18n.t('queue.nowPlaying'))).toBe(true))
		await waitFor(() => expect(hasTestID('queue-item-1')).toBe(true))
		expect(hasTestID('queue-item-0')).toBe(true)
		expect(hasTestID('queue-item-3')).toBe(true)
	})

	it('numbers a track queued twice by its first occurrence', async () => {
		usePlayerQueueStore.setState({ queue: [tracks[0]!, tracks[1]!, tracks[0]!] })
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasTestID('queue-item-0')).toBe(true))
		expect(hasTestID('queue-item-1')).toBe(true)
		expect(hasTestID('queue-item-2')).toBe(false)
	})

	it('skips to a row when the row itself is tapped', async () => {
		const items = [0, 1, 2, 3].map((n) => ({
			Id: `t${n}`,
			AlbumId: 'album',
			Name: `Title ${n}`,
			Type: 'Audio',
			RunTimeTicks: 2_000_000_000,
		})) as BaseItemDto[]
		await loadNewQueue({
			track: items[1]!,
			index: 1,
			tracklist: items,
			queue: 'Recently Played',
			startPlayback: false,
		})
		await renderPlayer()
		usePlayerStore.getState().setPlayerOpen(true)
		await waitFor(() => expect(hasTestID('queue-item-2')).toBe(true))
		expect((await TrackPlayer.getState()).currentIndex).toBe(1)
		pressTestID('queue-item-2')
		let currentIndex = (await TrackPlayer.getState()).currentIndex
		for (let attempt = 0; currentIndex !== 2 && attempt < 20; attempt++) {
			await new Promise((resolve) => setTimeout(resolve, 250))
			currentIndex = (await TrackPlayer.getState()).currentIndex
		}
		expect(currentIndex).toBe(2)
	})
})
