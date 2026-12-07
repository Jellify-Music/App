import { QueryClientProvider } from '@tanstack/react-query'
import { PlayerQueue, TrackPlayer, type TrackItem } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	render,
	waitFor,
} from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { View } from 'nitro-ui-renderer'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import useJellifyStore from '../../../stores/auth'
import { loadNewQueue } from '../../../player/queuing'
import { Haptics } from '../../../configs/haptics.config'
import Lyrics from '../../Lyrics/lyrics'
import { queryClient } from '../../../api/client'
import LyricsQueryKey from '../../../api/queries/lyrics/keys'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { usePlayerPlaybackStore } from '../../../stores/player/playback'
import i18n from '../../../i18n'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import {
	hasText,
	press,
	recordPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const MIN_TRACK_TICKS = 200_000_000

const track = {
	id: 't1',
	title: 'Title',
	artist: 'Artist',
	album: 'Album',
	duration: 200,
	url: 'http://127.0.0.1:8096/Audio/t1/stream',
	artwork: '',
	extraPayload: { item: JSON.stringify({ Id: 't1' }), sessionId: 's', mediaSourceInfo: '{}' },
} as unknown as TrackItem

const lyrics = Array.from({ length: 30 }, (_, i) => ({
	Text: `Line number ${i}`,
	Start: i * 50_000_000,
}))

let haptics = 0
const originalInfo = Haptics.info

async function setLyrics(data: typeof lyrics) {
	const [engineTrack] = await TrackPlayer.getActualQueue()
	queryClient.setQueryData(LyricsQueryKey(null), data)
	queryClient.setQueryData(LyricsQueryKey(engineTrack ?? null), data)
}

async function renderLyrics() {
	await render(
		<ThemeProvider>
			<QueryClientProvider client={queryClient}>
				<View layout={{ width: 400, height: 600 }}>
					<Lyrics />
				</View>
			</QueryClientProvider>
		</ThemeProvider>,
	)
}

beforeAll(async () => {
	const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
	const { data } = await getAuthenticationApi(api).authenticateUserByName({
		authenticateUserByName: { Username: 'demo', Pw: '' },
	})
	const accessToken = data.AccessToken!
	useJellifyStore.setState({
		server: { url: SERVER, address: ADDRESS },
		user: { id: data.User!.Id!, name: 'demo', accessToken },
		library: undefined,
	})
	const response = await fetch(
		`${SERVER}/Items?userId=${data.User!.Id}&IncludeItemTypes=Audio&Recursive=true&Limit=60`,
		{ headers: { Authorization: `MediaBrowser Token="${accessToken}"` } },
	)
	const { Items } = (await response.json()) as { Items: BaseItemDto[] }
	const engineTrack = Items.find(
		(item) => item.Container === 'mp3' && (item.RunTimeTicks ?? 0) >= MIN_TRACK_TICKS,
	)!
	await loadNewQueue({
		track: engineTrack,
		index: 0,
		tracklist: [engineTrack],
		queue: 'Library',
		startPlayback: false,
	})
	const queue = await TrackPlayer.getActualQueue()
	await TrackPlayer.updateTracks(
		queue.map((item) => ({
			...item,
			url: `${SERVER}/Audio/${item.id}/stream?static=true`,
		})),
	)
})

afterAll(async () => {
	await TrackPlayer.pause()
	const current = PlayerQueue.getCurrentPlaylistId()
	if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
	await useJellifyStore.persist.rehydrate()
})

beforeEach(() => {
	haptics = 0
	Haptics.info = (() => {
		haptics += 1
	}) as typeof Haptics.info
	usePlayerQueueStore.setState({ queue: [track], currentIndex: 0 })
	usePlayerPlaybackStore.setState({ position: 0 })
	recordPresses()
})

afterEach(() => {
	Haptics.info = originalInfo
	queryClient.clear()
	usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
	usePlayerPlaybackStore.setState({ position: 0 })
	stopRecordingPresses()
})

describe('Lyrics', () => {
	it('shows no lyrics message only after two seconds', async () => {
		await setLyrics([])
		await renderLyrics()

		expect(hasText(i18n.t('lyrics.none'))).toBe(false)
		await waitFor(() => expect(hasText(i18n.t('lyrics.none'))).toBe(true), { timeout: 4000 })
	})

	it('renders the lyric lines', async () => {
		await setLyrics(lyrics)
		await renderLyrics()

		await waitFor(() => expect(hasText('Line number 0')).toBe(true))
		expect(hasText(i18n.t('lyrics.none'))).toBe(false)
	})

	it('handles a tap on a line with haptics and a seek', async () => {
		await setLyrics(lyrics)
		await renderLyrics()
		await waitFor(() => expect(hasText('Line number 1')).toBe(true))

		expect((await TrackPlayer.getState()).currentPosition).toBeLessThan(1)

		press('Line number 1')

		await waitFor(() => expect(haptics).toBe(2))
		await waitFor(
			async () => {
				const position = (await TrackPlayer.getState()).currentPosition
				expect(Math.abs(position - 5)).toBeLessThan(1)
			},
			{ timeout: 15000 },
		)
	})
})
