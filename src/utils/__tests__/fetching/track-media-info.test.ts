import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { TrackItem } from 'nitro-ui-player'

const queryForMediaInfo = mock()

mock.module('../../../api/queries/media/queries', () => ({
	__esModule: true,
	default: queryForMediaInfo,
}))

mock.module('../../../stores/auth/utils', () => ({
	getApi: mock().mockReturnValue({ basePath: 'https://jellyfin.example.com' }),
}))

const { default: resolveTrackUrls } = await import('../../fetching/track-media-info')

const createTrack = (id: string): TrackItem =>
	({
		id,
		url: '',
		duration: 10,
		extraPayload: { item: JSON.stringify({ Id: id }), headers: { AUTHORIZATION: 'token' } },
	}) as unknown as TrackItem

beforeEach(() => queryForMediaInfo.mockReset())

describe('resolveTrackUrls', () => {
	it('builds the static stream URL and fills the payload', async () => {
		queryForMediaInfo.mockResolvedValue({
			PlaySessionId: 'session',
			MediaSources: [{ Id: 'a', RunTimeTicks: 1805000000 }],
		})

		const [track] = await resolveTrackUrls([createTrack('a')], 'stream')

		expect(track!.url).toBe(
			'https://jellyfin.example.com/Audio/a/stream?playSessionId=session&startTimeTicks=0&static=true',
		)
		expect(track!.duration).toBe(181)
		expect(track!.extraPayload).toMatchObject({
			sessionId: 'session',
			mediaSourceInfo: JSON.stringify({ Id: 'a', RunTimeTicks: 1805000000 }),
			headers: { AUTHORIZATION: 'token' },
		})
	})

	it('uses the server transcoding URL when present', async () => {
		queryForMediaInfo.mockResolvedValue({
			PlaySessionId: 'session',
			MediaSources: [{ TranscodingUrl: '/Audio/a/main.m3u8?x=1' }],
		})

		const [track] = await resolveTrackUrls([createTrack('a')], 'stream')

		expect(track!.url).toBe('https://jellyfin.example.com/Audio/a/main.m3u8?x=1')
		expect(track!.duration).toBe(10)
	})

	it('uses StartTimeTicks and a generated session when there are no media sources', async () => {
		queryForMediaInfo.mockResolvedValue({ MediaSources: [] })

		const [track] = await resolveTrackUrls([createTrack('a')], 'stream')

		expect(track!.url).toMatch(
			/^https:\/\/jellyfin\.example\.com\/Audio\/a\/stream\?playSessionId=[\w-]+&StartTimeTicks=0&static=true$/,
		)
		expect(track!.extraPayload).toMatchObject({ mediaSourceInfo: '{}', sessionId: '' })
	})

	it('returns a track unchanged when its playback info fails', async () => {
		queryForMediaInfo.mockRejectedValue(new Error('boom'))
		const original = createTrack('a')

		const [track] = await resolveTrackUrls([original], 'stream')

		expect(track).toBe(original)
	})
})
