import { describe, expect, it, mock } from 'bun:test'
import { TrackPlayer, type TrackItem } from 'nitro-ui-player'

mock.module('app-androidpermissions', () => ({ AndroidPermissions: class {} }))

const { default: applyAudioNormalizationIfEnabled, calculateTrackVolume } =
	await import('../../audio/normalization')
const { usePlayerSettingsStore } = await import('../../../stores/settings/player')

const setVolume = TrackPlayer.setVolume as ReturnType<typeof mock>

const trackWith = (item: object): TrackItem =>
	({
		id: 't',
		title: 't',
		artist: 'a',
		album: 'b',
		url: '',
		extraPayload: { item: JSON.stringify(item) },
		duration: 1,
	}) as unknown as TrackItem

describe('Normalization Module', () => {
	it('should calculate the volume for a track with a normalization gain of 6', () => {
		const track: TrackItem = {
			id: 'test-track-1',
			title: 'Test Track 1',
			artist: 'Test Artist',
			album: 'Test Album',
			url: 'https://example.com/track.mp3',
			extraPayload: {
				item: JSON.stringify({
					NormalizationGain: 6, // 6 Gain means the track is quieter than the target volume
				}),
				sourceType: 'stream',
				sessionId: 'TEST_SESSION_ID',
			},
			duration: 420,
		}

		const volume = calculateTrackVolume(track)

		expect(volume).toBe(100) // This module caps volume at 100 to prevent clipping
	})

	it('should calculate the volume for a track with a normalization gain of 0', () => {
		const track: TrackItem = {
			id: 'test-track-2',
			title: 'Test Track 2',
			artist: 'Test Artist',
			album: 'Test Album',
			url: 'https://example.com/track.mp3',
			extraPayload: {
				item: JSON.stringify({
					NormalizationGain: 0, // 0 Gain means the track is at the target volume
				}),
				sourceType: 'stream',
				sessionId: 'TEST_SESSION_ID',
			},
			duration: 420,
		}

		const volume = calculateTrackVolume(track)

		expect(volume).toBe(100) // No normalization gain means the track is at the target volume
	})

	it('should calculate the volume for a track with a normalization gain of -10', () => {
		const track: TrackItem = {
			id: 'test-track-3',
			title: 'Test Track 3',
			artist: 'Test Artist',
			album: 'Test Album',
			url: 'https://example.com/track.mp3',
			extraPayload: {
				item: JSON.stringify({
					NormalizationGain: -6, // -6 Gain means the track is louder than the target volume
				}),
				sourceType: 'stream',
				sessionId: 'TEST_SESSION_ID',
			},
			duration: 420,
		}

		const volume = calculateTrackVolume(track)

		expect(volume).toBeCloseTo(50.1187233627, 6) // 10^(-6/20) * 100
	})

	it('returns full volume without a normalization gain', () => {
		expect(calculateTrackVolume(trackWith({}))).toBe(100)
		expect(calculateTrackVolume(trackWith({ NormalizationGain: null }))).toBe(100)
	})

	it('clamps gains below -10 dB to -10 dB', () => {
		expect(calculateTrackVolume(trackWith({ NormalizationGain: -30 }))).toBeCloseTo(
			31.6227766,
			6,
		)
	})

	it('applies the gain only when normalization is enabled', async () => {
		const track = trackWith({ NormalizationGain: -7.2 })
		setVolume.mockClear()

		usePlayerSettingsStore.setState({ enableAudioNormalization: false })
		await applyAudioNormalizationIfEnabled(track)
		expect(setVolume).toHaveBeenLastCalledWith(100)

		usePlayerSettingsStore.setState({ enableAudioNormalization: true })
		await applyAudioNormalizationIfEnabled(track)
		expect(setVolume).toHaveBeenLastCalledWith(Math.pow(10, -7.2 / 20) * 100)

		usePlayerSettingsStore.setState({ enableAudioNormalization: false })
	})
})
