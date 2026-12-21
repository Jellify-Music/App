import { afterEach, describe, expect, it } from 'bun:test'
import { Platform } from 'nitro-ui-core'
import { formatContainerName } from '../../audio/quality-badge'
import { isAndroidTranscode, parseBitrateFromTranscodingUrl } from '../../audio/transcoding'

const originalOS = Platform.OS

afterEach(() => {
	;(Platform as { OS: string }).OS = originalOS
})

describe('formatContainerName', () => {
	it('upper-cases the container', () => {
		expect(formatContainerName(900_000, 'flac')).toBe('FLAC')
		expect(formatContainerName(320_000, 'mp3')).toBe('MP3')
	})

	it('names mov containers ALAC above 256 kbps and AAC otherwise', () => {
		expect(formatContainerName(256_001, 'mov,mp4,m4a,3gp,3g2,mj2')).toBe('ALAC')
		expect(formatContainerName(256_000, 'mov,mp4,m4a,3gp,3g2,mj2')).toBe('AAC')
		expect(formatContainerName(128_000, 'MOV')).toBe('AAC')
	})

	it('names ogg and opus containers OPUS', () => {
		expect(formatContainerName(128_000, 'ogg')).toBe('OPUS')
		expect(formatContainerName(128_000, 'opus')).toBe('OPUS')
	})

	it('maps ts to AAC on Android only', () => {
		;(Platform as { OS: string }).OS = 'android'
		expect(formatContainerName(128_000, 'ts')).toBe('AAC')
		;(Platform as { OS: string }).OS = 'ios'
		expect(formatContainerName(128_000, 'ts')).toBe('TS')
	})
})

describe('isAndroidTranscode', () => {
	it('is true only for ts on Android', () => {
		;(Platform as { OS: string }).OS = 'android'
		expect(isAndroidTranscode('TS')).toBe(true)
		expect(isAndroidTranscode('mp3')).toBe(false)
		;(Platform as { OS: string }).OS = 'ios'
		expect(isAndroidTranscode('ts')).toBe(false)
	})
})

describe('parseBitrateFromTranscodingUrl', () => {
	it('reads the AudioBitrate query value', () => {
		expect(
			parseBitrateFromTranscodingUrl('/Audio/1/stream.mp3?a=b&AudioBitrate=192000&c=d'),
		).toBe(192000)
	})

	it('is undefined without an AudioBitrate parameter', () => {
		expect(parseBitrateFromTranscodingUrl('/Audio/1/stream.mp3?a=b')).toBeUndefined()
	})
})
