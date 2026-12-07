import { PlayerQueue, TrackPlayer, type TrackItem } from 'nitro-ui-player'
import { Platform } from 'nitro-ui-core'
import { afterAll, beforeAll, describe, expect, it, waitFor } from 'nitro-ui-harness'
import { configureNitroPlayer } from '../../player'
import { DEFAULT_PLAYER_LOOKAHEAD } from '../../../configs/player/index.config'
import { notificationButtons } from '../../player/utils/favorite-button'

const server = `http://${Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'}`
const authorization =
	'MediaBrowser Client="Jellify", Device="Harness", DeviceId="harness-76", Version="0"'
const CANDIDATES = 5
const MIN_TRACK_TICKS = 400_000_000

interface Auth {
	AccessToken: string
	User: { Id: string }
}

interface Items {
	Items: Array<{
		Id: string
		Name: string
		Artists?: string[]
		Album?: string
		RunTimeTicks?: number
		Container?: string
	}>
}

async function loadTracks(): Promise<TrackItem[]> {
	const auth = (await fetch(`${server}/Users/AuthenticateByName`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: authorization },
		body: JSON.stringify({ Username: 'demo', Pw: '' }),
	}).then((response) => response.json())) as unknown as Auth
	const items = (await fetch(
		`${server}/Items?userId=${auth.User.Id}&IncludeItemTypes=Audio&Recursive=true&Limit=60`,
		{ headers: { Authorization: `${authorization}, Token="${auth.AccessToken}"` } },
	).then((response) => response.json())) as unknown as Items
	return items.Items.filter(
		(item) => item.Container === 'mp3' && (item.RunTimeTicks ?? 0) >= MIN_TRACK_TICKS,
	)
		.slice(0, CANDIDATES)
		.map((item) => ({
			id: item.Id,
			url: `${server}/Audio/${item.Id}/stream?static=true`,
			extraPayload: { headers: { AUTHORIZATION: auth.AccessToken } },
			title: item.Name,
			artist: item.Artists?.[0] ?? 'Unknown',
			album: item.Album ?? 'Unknown',
			duration: (item.RunTimeTicks ?? 0) / 10_000_000,
			artwork: '',
		}))
}

async function reachesPlaying(playlistId: string, track: TrackItem) {
	await PlayerQueue.loadPlaylist(playlistId, 0)
	await TrackPlayer.play()
	let start = 0
	try {
		await waitFor(
			async () => {
				const state = await TrackPlayer.getState()
				expect(state.currentTrack?.id).toBe(track.id)
				expect(state.currentState).toBe('playing')
				start = state.currentPosition
			},
			{ timeout: 20000 },
		)
		await waitFor(
			async () => {
				expect((await TrackPlayer.getState()).currentPosition).toBeGreaterThan(start + 1)
			},
			{ timeout: 15000 },
		)
		return true
	} catch {
		return false
	}
}

describe('player engine', () => {
	const playlistIds: string[] = []

	beforeAll(async () => {
		const empty = await PlayerQueue.createPlaylist('Empty')
		await PlayerQueue.loadPlaylist(empty)
		await PlayerQueue.deletePlaylist(empty)
		await configureNitroPlayer({
			lookaheadCount: DEFAULT_PLAYER_LOOKAHEAD,
			androidAutoEnabled: Platform.OS === 'android',
			carPlayEnabled: false,
			showInNotification: true,
			androidNotificationIcon: 'ic_notification',
			notificationButtons,
		})
	})

	afterAll(async () => {
		await TrackPlayer.pause()
		for (const id of playlistIds) await PlayerQueue.deletePlaylist(id)
	})

	it('has no current track before anything is loaded', async () => {
		const state = await TrackPlayer.getState()
		expect(state.currentTrack ?? null).toBeNull()
	})

	it('plays a Jellyfin track and advances the position', async () => {
		const tracks = await loadTracks()
		expect(tracks.length).toBeGreaterThan(0)
		const failed: string[] = []
		let played: TrackItem | undefined
		for (const track of tracks) {
			const playlistId = await PlayerQueue.createPlaylist(`harness-${track.id}`)
			playlistIds.push(playlistId)
			await PlayerQueue.addTracksToPlaylist(playlistId, [track])
			if (await reachesPlaying(playlistId, track)) {
				played = track
				break
			}
			failed.push(`${track.id} ${track.title}`)
		}
		console.log(`failed tracks: ${JSON.stringify(failed)}`)
		expect(played).toBeDefined()
	}, 120000)

	it('pauses and seeks', async () => {
		await TrackPlayer.pause()
		await waitFor(async () => {
			expect((await TrackPlayer.getState()).currentState).toBe('paused')
		})
		await TrackPlayer.seek(30)
		await waitFor(async () => {
			expect((await TrackPlayer.getState()).currentPosition).toBeGreaterThanOrEqual(29)
		})
	})
})
