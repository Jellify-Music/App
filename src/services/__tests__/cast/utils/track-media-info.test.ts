import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'
import { Cast, TrackPlayer, resetNitroPlayerMock } from '../../../../../tests/mocks/nitro-ui-player'

const queryForMediaInfo = mock()
const captureError = mock()
const api: { basePath: string; accessToken: string | undefined } = {
	basePath: 'https://jellyfin.example.com',
	accessToken: 'token',
}

mock.module('../../../../api/queries/media/queries', () => ({
	__esModule: true,
	default: queryForMediaInfo,
}))

mock.module('../../../../stores/auth/utils', () => ({
	getApi: () => api,
}))

mock.module('../../../../utils/logging', () => ({
	captureError,
	LoggingContext: { Cast: 'Cast' },
}))

const { updateCastTrackMediaInfo } = await import('../../../cast/utils/track-media-info')

const createTrack = (id: string, url = `file:///downloads/${id}.mp3`): TrackItem =>
	({
		id,
		title: id,
		artist: 'Artist',
		album: 'Album',
		duration: 10,
		url,
		extraPayload: { item: JSON.stringify({ Id: id }) },
	}) as unknown as TrackItem

const staticInfo = (id: string) => ({
	PlaySessionId: `session-${id}`,
	MediaSources: [{ Id: id, RunTimeTicks: 100000000 }],
})

const castUrls = () => Cast.setCastUrls.mock.calls.at(-1)?.[0] as Record<string, string>

beforeEach(() => {
	resetNitroPlayerMock()
	queryForMediaInfo.mockReset()
	captureError.mockReset()
	api.accessToken = 'token'
})

describe('updateCastTrackMediaInfo', () => {
	it('resolves with the cast profile and appends api_key to static stream URLs', async () => {
		queryForMediaInfo.mockImplementation(async (id: string) => staticInfo(id))

		await updateCastTrackMediaInfo([createTrack('a'), createTrack('b')])

		expect(queryForMediaInfo.mock.calls.map((call) => call.slice(0, 2))).toEqual([
			['a', 'cast'],
			['b', 'cast'],
		])
		expect(Cast.setCastUrls).toHaveBeenCalledTimes(1)
		expect(castUrls()).toEqual({
			a: 'https://jellyfin.example.com/Audio/a/stream?playSessionId=session-a&startTimeTicks=0&static=true&api_key=token',
			b: 'https://jellyfin.example.com/Audio/b/stream?playSessionId=session-b&startTimeTicks=0&static=true&api_key=token',
		})
	})

	it('keeps a transcoding URL that already carries ApiKey as it is', async () => {
		queryForMediaInfo.mockResolvedValue({
			PlaySessionId: 's',
			MediaSources: [{ TranscodingUrl: '/Audio/a/universal?ApiKey=server&Container=aac' }],
		})

		await updateCastTrackMediaInfo([createTrack('a')])

		expect(castUrls()).toEqual({
			a: 'https://jellyfin.example.com/Audio/a/universal?ApiKey=server&Container=aac',
		})
	})

	it('keeps an api_key parameter that is already there', async () => {
		queryForMediaInfo.mockResolvedValue({
			MediaSources: [{ TranscodingUrl: '/Audio/a/main.m3u8?x=1&api_key=server' }],
		})

		await updateCastTrackMediaInfo([createTrack('a')])

		expect(castUrls().a).toBe(
			'https://jellyfin.example.com/Audio/a/main.m3u8?x=1&api_key=server',
		)
	})

	it('starts the query with ? when the URL has none and encodes the token', async () => {
		api.accessToken = 'a b&c'
		queryForMediaInfo.mockResolvedValue({
			MediaSources: [{ TranscodingUrl: '/Audio/a/stream.aac' }],
		})

		await updateCastTrackMediaInfo([createTrack('a')])

		expect(castUrls().a).toBe(
			'https://jellyfin.example.com/Audio/a/stream.aac?api_key=a%20b%26c',
		)
	})

	it('leaves the URL alone without an access token', async () => {
		api.accessToken = undefined
		queryForMediaInfo.mockResolvedValue(staticInfo('a'))

		await updateCastTrackMediaInfo([createTrack('a')])

		expect(castUrls().a).toBe(
			'https://jellyfin.example.com/Audio/a/stream?playSessionId=session-a&startTimeTicks=0&static=true',
		)
	})

	it('leaves out tracks whose playback info failed so the player asks again', async () => {
		const warn = console.warn
		console.warn = () => {}
		queryForMediaInfo.mockImplementation(async (id: string) => {
			if (id === 'b') throw new Error('offline')
			return staticInfo(id)
		})

		await updateCastTrackMediaInfo([createTrack('a'), createTrack('b')])
		console.warn = warn

		expect(Object.keys(castUrls())).toEqual(['a'])
	})

	it('sends an empty map when nothing resolved', async () => {
		const warn = console.warn
		console.warn = () => {}
		queryForMediaInfo.mockRejectedValue(new Error('offline'))

		await updateCastTrackMediaInfo([createTrack('a')])
		console.warn = warn

		expect(castUrls()).toEqual({})
		expect(captureError).not.toHaveBeenCalled()
	})

	it('never touches the phone queue', async () => {
		queryForMediaInfo.mockResolvedValue(staticInfo('a'))

		await updateCastTrackMediaInfo([createTrack('a')])

		expect(TrackPlayer.updateTracks).not.toHaveBeenCalled()
	})

	it('reports a failed hand-off to the receiver', async () => {
		const error = new Error('not casting')
		queryForMediaInfo.mockResolvedValue(staticInfo('a'))
		Cast.setCastUrls.mockRejectedValueOnce(error)

		await updateCastTrackMediaInfo([createTrack('a')])

		expect(captureError).toHaveBeenCalledWith(error, 'Cast', 'Failed to resolve Cast URLs')
	})
})
