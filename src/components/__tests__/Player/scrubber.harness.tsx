import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PlayerQueue, TrackPlayer, type TrackItem } from 'nitro-ui-player'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { afterAll, beforeAll, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import Scrubber from '../../Player/components/scrubber'
import AXIOS_INSTANCE from '../../../configs/networking/axios.config'
import { JellyfinInfo } from '../../../api/info'
import useJellifyStore from '../../../stores/auth'
import { usePlayerQueueStore } from '../../../stores/player/queue'
import { usePlayerSettingsStore } from '../../../stores/settings/player'
import useAudioSpecsSheetStore from '../../../stores/audio-specs'
import ALL_DOWNLOADS_QUERY from '../../../hooks/downloads/queries'
import { loadNewQueue } from '../../../player/queuing'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import { calculateRunTimeFromSeconds } from '../../Global/utils/time-codes'
import {
	hasText,
	press,
	recognizerOf,
	recordPresses,
	resetPresses,
	stopRecordingPresses,
} from '../../../__tests__/support/press'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`
const MIN_TRACK_SECONDS = 40
const WIDTH = 400
const SEEK_FRACTION = 0.8

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type Drag = { onLongPress: (recognizer: unknown, view: unknown) => void }

const touch = (state: GestureRecognizerState, x: number) => ({ state, location: () => ({ x }) })

describe('Player scrubber against the local fixture server', () => {
	let tracks: BaseItemDto[] = []
	let column: ViewRef | null = null
	let queryClient = new QueryClient()

	const mediaSourceInfo = (info: object) => {
		const queue = usePlayerQueueStore.getState().queue
		const current = queue[0]!
		const extraPayload = {
			...(current.extraPayload as object),
			mediaSourceInfo: JSON.stringify(info),
		}
		usePlayerQueueStore.setState({ queue: [{ ...current, extraPayload } as TrackItem] })
	}

	const renderScrubber = async (downloads: object[] = []) => {
		column = null
		queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
		queryClient.setQueryData(ALL_DOWNLOADS_QUERY.queryKey, downloads)
		recordPresses()
		await render(
			<QueryClientProvider client={queryClient}>
				<ThemeProvider>
					<View layout={{ width: WIDTH }}>
						<View
							ref={(view) => {
								column = view
							}}>
							<Scrubber />
						</View>
					</View>
				</ThemeProvider>
			</QueryClientProvider>,
		)
		await waitFor(() => expect(column?.getFrame().height ?? 0).toBeGreaterThan(0))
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
		tracks = Items.filter(
			(item) =>
				item.Container === 'mp3' &&
				(item.RunTimeTicks ?? 0) >= MIN_TRACK_SECONDS * 10_000_000,
		).slice(0, 3)
		await loadNewQueue({
			track: tracks[0],
			index: 0,
			tracklist: tracks,
			queue: 'Library',
			startPlayback: false,
		})
		const queue = await TrackPlayer.getActualQueue()
		await TrackPlayer.updateTracks(
			queue.map((track) => ({
				...track,
				url: `${SERVER}/Audio/${track.id}/stream?static=true`,
			})),
		)
		await TrackPlayer.play()
	})

	afterAll(async () => {
		stopRecordingPresses()
		await TrackPlayer.pause()
		const current = PlayerQueue.getCurrentPlaylistId()
		if (current) await PlayerQueue.deletePlaylist(current).catch(() => undefined)
		usePlayerSettingsStore.setState({ displayAudioQualityBadge: false })
		useAudioSpecsSheetStore.setState({ params: undefined })
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		await useJellifyStore.persist.rehydrate()
	})

	it('shows elapsed and total time and seeks on release', async () => {
		expect(tracks.length).toBeGreaterThan(0)
		for (let i = 0; i < 80 && (await TrackPlayer.getState()).totalDuration <= 0; i++) {
			await wait(250)
		}
		await renderScrubber()
		const total = usePlayerQueueStore.getState().queue[0]!.duration
		expect(total).toBeGreaterThanOrEqual(MIN_TRACK_SECONDS)
		await waitFor(() => expect(hasText(calculateRunTimeFromSeconds(total))).toBe(true), {
			timeout: 15000,
		})

		const slider = recognizerOf('') as unknown as Drag
		resetPresses()
		slider.onLongPress(touch(GestureRecognizerState.Began, WIDTH * 0.25), column)
		slider.onLongPress(touch(GestureRecognizerState.Changed, WIDTH * SEEK_FRACTION), column)
		const dragged = Math.round(total * SEEK_FRACTION)
		await waitFor(() => expect(hasText(calculateRunTimeFromSeconds(dragged))).toBe(true))
		slider.onLongPress(touch(GestureRecognizerState.Ended, WIDTH * SEEK_FRACTION), column)

		await waitFor(
			async () => {
				const position = (await TrackPlayer.getState()).currentPosition
				expect(Math.abs(position - total * SEEK_FRACTION)).toBeLessThan(5)
			},
			{ timeout: 15000 },
		)
		await waitFor(
			() => {
				const seconds = [0, 1, 2, 3, 4].map((offset) => dragged + offset)
				expect(seconds.some((second) => hasText(calculateRunTimeFromSeconds(second)))).toBe(
					true,
				)
			},
			{ timeout: 5000 },
		)
	}, 60000)

	it('shows the new elapsed time after a tap-seek while paused', async () => {
		await TrackPlayer.pause()
		await renderScrubber()
		const total = usePlayerQueueStore.getState().queue[0]!.duration
		const slider = recognizerOf('') as unknown as Drag
		const target = Math.round(total * 0.7)
		slider.onLongPress(touch(GestureRecognizerState.Began, WIDTH * 0.7), column)
		slider.onLongPress(touch(GestureRecognizerState.Ended, WIDTH * 0.7), column)
		await waitFor(() => expect(hasText(calculateRunTimeFromSeconds(target))).toBe(true), {
			timeout: 5000,
		})
		await wait(1500)
		expect(hasText(calculateRunTimeFromSeconds(target))).toBe(true)
	}, 30000)

	it('hides the quality badge unless the setting is on', async () => {
		usePlayerSettingsStore.setState({ displayAudioQualityBadge: false })
		mediaSourceInfo({ Container: 'flac', Bitrate: 1_000_000 })
		await renderScrubber()
		await wait(500)
		expect(hasText('1000kbps FLAC')).toBe(false)

		usePlayerSettingsStore.setState({ displayAudioQualityBadge: true })
		await waitFor(() => expect(hasText('1000kbps FLAC')).toBe(true))
	}, 30000)

	it('names transcoded streams from the AudioBitrate of the transcoding url', async () => {
		usePlayerSettingsStore.setState({ displayAudioQualityBadge: true })
		mediaSourceInfo({
			Container: 'flac',
			TranscodingContainer: 'mov',
			TranscodingUrl: '/Audio/x/stream.m4a?a=1&AudioBitrate=192000&b=2',
		})
		await renderScrubber()
		await waitFor(() => expect(hasText('192kbps AAC')).toBe(true), { timeout: 5000 })
	}, 30000)

	it('opens the audio specs sheet with streaming info, or downloaded info for downloads', async () => {
		usePlayerSettingsStore.setState({ displayAudioQualityBadge: true })
		mediaSourceInfo({ Container: 'flac', Bitrate: 1_000_000 })
		await renderScrubber()
		await waitFor(() => expect(hasText('1000kbps FLAC')).toBe(true))
		press('1000kbps FLAC')
		const streaming = useAudioSpecsSheetStore.getState().params
		expect(streaming?.streamingMediaSourceInfo?.Container).toBe('flac')
		expect(streaming?.downloadedMediaSourceInfo).toBeUndefined()

		useAudioSpecsSheetStore.setState({ params: undefined })
		await renderScrubber()
		const id = usePlayerQueueStore.getState().queue[0]!.id
		queryClient.setQueryData(ALL_DOWNLOADS_QUERY.queryKey, [{ originalTrack: { id } }])
		await waitFor(() => {
			press('1000kbps FLAC', 0)
			expect(
				useAudioSpecsSheetStore.getState().params?.downloadedMediaSourceInfo,
			).toBeDefined()
		})
		expect(useAudioSpecsSheetStore.getState().params?.streamingMediaSourceInfo).toBeUndefined()
	}, 30000)
})
