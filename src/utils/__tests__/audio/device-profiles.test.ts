import { afterEach, describe, expect, it } from 'bun:test'
import type { DeviceProfile } from '@jellyfin/sdk/lib/generated-client'
import { Platform } from 'nitro-ui-core'
import { StreamingQuality } from '../../../enums/audio-quality'
import type { SourceType } from '../../../types/JellifyTrack'

type DeviceProfiles = typeof import('../../audio/device-profiles')

let loads = 0
const originalOS = Platform.OS

afterEach(() => {
	;(Platform as { OS: string }).OS = originalOS
})

const load = async (os: string): Promise<DeviceProfiles> => {
	;(Platform as { OS: string }).OS = os
	return (await import(`../../audio/device-profiles?load=${loads++}`)) as DeviceProfiles
}

/**
 * The streaming profile as {@link Platform.OS} builds it.
 * The module picks its profiles when it loads.
 */
const profileFor = async (
	os: string,
	quality: StreamingQuality,
	type: SourceType = 'stream',
): Promise<DeviceProfile> => (await load(os)).getDeviceProfile(quality, type)

/**
 * Checks if a given container and codec combination can be directly played on the specified OS and streaming quality.
 *
 * @param os The operating system to simulate (e.g., 'ios', 'android')
 * @param quality The streaming quality to test
 * @param container The media container format (e.g., 'm4a', 'mp4', 'ogg')
 * @param codec The audio codec (e.g., 'aac', 'opus')
 * @returns Whether the specified container and codec are supported for direct play on the given OS and quality
 */
const directPlays = async (
	os: string,
	quality: StreamingQuality,
	container: string,
	codec?: string,
): Promise<boolean> =>
	(await profileFor(os, quality)).DirectPlayProfiles!.some(
		(p) =>
			p.Container!.split(',').includes(container) &&
			(p.AudioCodec === undefined || p.AudioCodec === codec),
	)

const LOSSY_QUALITIES = [StreamingQuality.High, StreamingQuality.Medium, StreamingQuality.Low]

describe('Profile metadata', () => {
	it('names the profile after the quality and source type', async () => {
		expect((await profileFor('ios', StreamingQuality.High)).Name).toBe(
			'High Quality Audio Stream',
		)
		expect((await profileFor('android', StreamingQuality.Original, 'download')).Name).toBe(
			'Original Quality Audio Download',
		)
	})

	it('gives every profile a unique id', async () => {
		const first = await profileFor('ios', StreamingQuality.Original)
		const second = await profileFor('ios', StreamingQuality.Original)
		expect(first.Id).toBeTruthy()
		expect(first.Id).not.toBe(second.Id)
	})
})

describe('Bitrate limits', () => {
	it('effectively removes the bitrate caps at original quality', async () => {
		const profile = await profileFor('ios', StreamingQuality.Original)
		expect(profile.MaxStaticBitrate).toBe(100_000_000)
		expect(profile.MaxStaticMusicBitrate).toBe(100_000_000)
		expect(profile.MaxStreamingBitrate).toBe(120_000_000)
		expect(profile.MusicStreamingTranscodingBitrate).toBeUndefined()
	})

	it.each([
		[StreamingQuality.High, 320_000],
		[StreamingQuality.Medium, 256_000],
		[StreamingQuality.Low, 192_000],
	])('caps every bitrate at %s quality to %i', async (quality, bitrate) => {
		const profile = await profileFor('android', quality)
		expect(profile.MaxStaticBitrate).toBe(bitrate)
		expect(profile.MaxStaticMusicBitrate).toBe(bitrate)
		expect(profile.MaxStreamingBitrate).toBe(bitrate)
		expect(profile.MusicStreamingTranscodingBitrate).toBe(bitrate)
	})

	it('builds the same bitrate limits on every platform', async () => {
		const pick = ({
			Id,
			DirectPlayProfiles,
			TranscodingProfiles,
			CodecProfiles,
			...rest
		}: DeviceProfile) => rest
		for (const quality of Object.values(StreamingQuality)) {
			const ios = pick(await profileFor('ios', quality))
			expect(pick(await profileFor('android', quality))).toEqual(ios)
			expect(pick(await profileFor('web', quality))).toEqual(ios)
		}
	})
})

describe('Lossless filtering', () => {
	it.each(['ios', 'android'])(
		'direct plays FLAC and WAV at original quality on %s',
		async (os) => {
			expect(await directPlays(os, StreamingQuality.Original, 'flac')).toBe(true)
			expect(await directPlays(os, StreamingQuality.Original, 'wav')).toBe(true)
		},
	)

	it.each(LOSSY_QUALITIES)('transcodes FLAC and WAV at %s quality', async (quality) => {
		for (const os of ['ios', 'android', 'web']) {
			expect(await directPlays(os, quality, 'flac')).toBe(false)
			expect(await directPlays(os, quality, 'wav')).toBe(false)
		}
	})

	it.each(LOSSY_QUALITIES)('transcodes ALAC on iOS at %s quality', async (quality) => {
		expect(await directPlays('ios', quality, 'm4a', 'alac')).toBe(false)
		expect(await directPlays('ios', quality, 'm4b', 'alac')).toBe(false)
	})

	it.each(LOSSY_QUALITIES)(
		'keeps lossy formats direct playing at %s quality',
		async (quality) => {
			expect(await directPlays('ios', quality, 'mp3')).toBe(true)
			expect(await directPlays('ios', quality, 'm4a', 'aac')).toBe(true)
			expect(await directPlays('android', quality, 'mp3')).toBe(true)
			expect(await directPlays('android', quality, 'ogg', 'opus')).toBe(true)
		},
	)

	it('does not leak the lossy filter into later original quality profiles', async () => {
		const { getDeviceProfile } = await load('ios')

		const high: DeviceProfile = getDeviceProfile(StreamingQuality.High, 'stream')
		const original: DeviceProfile = getDeviceProfile(StreamingQuality.Original, 'stream')

		expect(original.DirectPlayProfiles!.length).toBeGreaterThan(high.DirectPlayProfiles!.length)
		expect(original.DirectPlayProfiles).toContainEqual(
			expect.objectContaining({ Container: 'flac' }),
		)
	})
})

describe('Android direct play', () => {
	it('streams AAC in M4A and MP4 as is, so it keeps a progress bar', async () => {
		expect(await directPlays('android', StreamingQuality.Original, 'm4a', 'aac')).toBe(true)
		expect(await directPlays('android', StreamingQuality.Original, 'mp4', 'aac')).toBe(true)
		expect(await directPlays('android', StreamingQuality.Original, 'aac')).toBe(true)
	})

	it('still transcodes ALAC, which Android cannot decode', async () => {
		expect(await directPlays('android', StreamingQuality.Original, 'm4a', 'alac')).toBe(false)
	})

	it('keeps AAC direct play at lower streaming qualities (it is not lossless)', async () => {
		expect(await directPlays('android', StreamingQuality.High, 'm4a', 'aac')).toBe(true)
		expect(await directPlays('android', StreamingQuality.High, 'flac')).toBe(false)
	})

	it('direct plays every Ogg codec, including Vorbis', async () => {
		expect(await directPlays('android', StreamingQuality.Original, 'ogg', 'vorbis')).toBe(true)
		expect(await directPlays('android', StreamingQuality.Original, 'ogg', 'opus')).toBe(true)
	})

	it('has no codec conditions', async () => {
		expect(
			(await profileFor('android', StreamingQuality.Original)).CodecProfiles,
		).toBeUndefined()
	})
})

describe('iOS direct play', () => {
	it('transcodes Opus in Ogg, which fails to play as is on iOS', async () => {
		for (const quality of Object.values(StreamingQuality)) {
			expect(await directPlays('ios', quality, 'ogg', 'opus')).toBe(false)
			expect(await directPlays('ios', quality, 'opus', 'opus')).toBe(false)
			expect(await directPlays('ios', quality, 'oga', 'opus')).toBe(false)
		}
	})

	it('has no codec conditions', async () => {
		expect((await profileFor('ios', StreamingQuality.Original)).CodecProfiles).toBeUndefined()
	})

	it('always transcodes Vorbis, which iOS cannot decode', async () => {
		for (const quality of Object.values(StreamingQuality)) {
			expect(await directPlays('ios', quality, 'ogg', 'vorbis')).toBe(false)
			expect(await directPlays('ios', quality, 'oga', 'vorbis')).toBe(false)
		}
	})

	it('streams AAC and ALAC in M4A and M4B as is at original quality', async () => {
		expect(await directPlays('ios', StreamingQuality.Original, 'm4a', 'aac')).toBe(true)
		expect(await directPlays('ios', StreamingQuality.Original, 'm4b', 'aac')).toBe(true)
		expect(await directPlays('ios', StreamingQuality.Original, 'm4a', 'alac')).toBe(true)
		expect(await directPlays('ios', StreamingQuality.Original, 'm4b', 'alac')).toBe(true)
		expect(await directPlays('ios', StreamingQuality.Original, 'aac')).toBe(true)
	})

	it('transcodes to AAC', async () => {
		expect((await profileFor('ios', StreamingQuality.High)).TranscodingProfiles).toEqual([
			expect.objectContaining({
				AudioCodec: 'aac',
				Container: 'aac',
				Context: 'Streaming',
				Protocol: 'http',
			}),
		])
	})

	it('builds the same profile on macOS', async () => {
		const strip = ({ Id, ...rest }: DeviceProfile) => rest
		expect(strip(await profileFor('macos', StreamingQuality.Original))).toEqual(
			strip(await profileFor('ios', StreamingQuality.Original)),
		)
	})
})

describe('Other platforms', () => {
	it('only direct plays the universal formats', async () => {
		expect(await directPlays('web', StreamingQuality.Original, 'mp3')).toBe(true)
		expect(await directPlays('web', StreamingQuality.Original, 'flac')).toBe(true)
		expect(await directPlays('web', StreamingQuality.Original, 'wav')).toBe(true)
		expect(await directPlays('web', StreamingQuality.Original, 'ogg', 'opus')).toBe(false)
		expect(await directPlays('web', StreamingQuality.Original, 'm4a', 'aac')).toBe(false)
	})

	it('transcodes to MP3', async () => {
		expect((await profileFor('web', StreamingQuality.High)).TranscodingProfiles).toEqual([
			expect.objectContaining({ AudioCodec: 'mp3', Container: 'mp3' }),
		])
	})
})

describe('Every platform', () => {
	it.each(['ios', 'android', 'web'])('only declares audio profiles on %s', async (os) => {
		const profile = await profileFor(os, StreamingQuality.Original)
		for (const p of [...profile.DirectPlayProfiles!, ...profile.TranscodingProfiles!]) {
			expect(p.Type).toBe('Audio')
		}
	})
})

describe('Transcoding protocol', () => {
	it('transcodes Android streams to HLS, so they stay seekable', async () => {
		expect((await profileFor('android', StreamingQuality.High)).TranscodingProfiles).toEqual([
			expect.objectContaining({
				AudioCodec: 'aac',
				Container: 'ts',
				Context: 'Streaming',
				Protocol: 'hls',
			}),
		])
	})

	it('keeps Android downloads on a single progressive file', async () => {
		expect(
			(await profileFor('android', StreamingQuality.High, 'download')).TranscodingProfiles,
		).toEqual([
			expect.objectContaining({ AudioCodec: 'opus', Container: 'ogg', Protocol: 'http' }),
		])
	})

	it.each(['ios', 'web'])('keeps %s streams progressive', async (os) => {
		for (const p of (await profileFor(os, StreamingQuality.High)).TranscodingProfiles!) {
			expect(p.Protocol).toBe('http')
		}
	})
})
