import { describe, expect, it, mock } from 'bun:test'
import type { PlaybackInfoResponse } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('../../../stores/auth/utils', () => ({
	getApi: mock().mockReturnValue({ basePath: 'https://jellyfin.example.com' }),
}))

const { default: buildAudioApiUrl } = await import('../../mapping/item-to-audio-api-url')

const paramsOf = (url: string) => new URL(url).searchParams

describe('buildAudioApiUrl', () => {
	it('streams a library track without live stream params', () => {
		const playbackInfo: PlaybackInfoResponse = {
			PlaySessionId: 'session',
			MediaSources: [{ Id: 'track-1', Container: 'flac' }],
		}

		const url = buildAudioApiUrl({ Id: 'track-1' }, playbackInfo)

		expect(url.startsWith('https://jellyfin.example.com/Audio/track-1/stream?')).toBe(true)
		expect(paramsOf(url).get('playSessionId')).toBe('session')
		expect(paramsOf(url).has('liveStreamId')).toBe(false)
		expect(paramsOf(url).has('mediaSourceId')).toBe(false)
	})

	it('plays an internet radio station from the live stream the server opened', () => {
		const playbackInfo: PlaybackInfoResponse = {
			PlaySessionId: 'session',
			MediaSources: [{ Id: 'source-1', LiveStreamId: 'live-1', Container: 'mp3' }],
		}

		const url = buildAudioApiUrl({ Id: 'station-1' }, playbackInfo)

		expect(url.startsWith('https://jellyfin.example.com/Audio/station-1/stream?')).toBe(true)
		expect(paramsOf(url).get('mediaSourceId')).toBe('source-1')
		expect(paramsOf(url).get('liveStreamId')).toBe('live-1')
		expect(paramsOf(url).get('static')).toBe('true')
	})
})
