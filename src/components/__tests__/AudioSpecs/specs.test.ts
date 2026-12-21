import { describe, expect, it } from 'bun:test'
import { getMediaSourceSpecs } from '../../AudioSpecs/specs'

describe('getMediaSourceSpecs', () => {
	it('reads bitrate and container from a direct stream', () => {
		expect(getMediaSourceSpecs({ Bitrate: 1411000, Container: 'flac' })).toEqual({
			bitrate: 1411000,
			container: 'flac',
			transcoded: false,
		})
	})

	it('reads the bitrate from the transcoding url and prefers the transcoding container', () => {
		expect(
			getMediaSourceSpecs({
				Bitrate: 1411000,
				Container: 'flac',
				TranscodingContainer: 'aac',
				TranscodingUrl: '/Audio/1/universal?Container=aac&AudioBitrate=192000&Foo=1',
			}),
		).toEqual({ bitrate: 192000, container: 'aac', transcoded: true })
	})

	it('falls back to the source bitrate when the transcoding url has none', () => {
		expect(
			getMediaSourceSpecs({ Bitrate: 1411000, TranscodingUrl: '/Audio/1/universal?a=b' })
				.bitrate,
		).toBe(1411000)
	})

	it('falls back to the container when the transcoding container is empty', () => {
		expect(
			getMediaSourceSpecs({ Container: 'mp3', TranscodingContainer: '', Bitrate: 320000 })
				.container,
		).toBe('mp3')
	})

	it('leaves bitrate and container undefined when absent', () => {
		expect(getMediaSourceSpecs({})).toEqual({
			bitrate: undefined,
			container: undefined,
			transcoded: false,
		})
	})
})
