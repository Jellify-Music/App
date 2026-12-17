import { beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-androidpermissions', () => ({ AndroidPermissions: class {} }))
import { TrackPlayer } from 'nitro-ui-player'
import type { StreamingQuality } from '../../../../enums/audio-quality'

const { usePlayerQueueStore } = await import('../../../player/queue')
const { storage } = await import('../../../../constants/storage')
const { usePlayerSettingsStore } = await import('../../../settings/player/index')
const { useUsageSettingsStore } = await import('../../../settings/usage')
const { useStreamingDeviceProfileStore, useDownloadingDeviceProfileStore } =
	await import('../../../profile')
const { getDeviceProfile } = await import('../../../../utils/audio/device-profiles')

const playerInitial = usePlayerSettingsStore.getState()
const usageInitial = useUsageSettingsStore.getState()
const configure = TrackPlayer.configure as ReturnType<typeof mock>

beforeEach(() => {
	usePlayerSettingsStore.setState(playerInitial, true)
	useUsageSettingsStore.setState(usageInitial, true)
	storage.clearAll()
	configure.mockClear()
})

describe('player settings store', () => {
	it('has the upstream defaults', () => {
		expect(usePlayerSettingsStore.getState()).toMatchObject({
			streamingQuality: 'original',
			enableAudioNormalization: false,
			displayAudioQualityBadge: false,
			lookahead: 3,
		})
	})

	it('re-derives the streaming device profile when the quality changes', () => {
		usePlayerSettingsStore.getState().setStreamingQuality('low' as StreamingQuality)
		expect(usePlayerSettingsStore.getState().streamingQuality as string).toBe('low')
		expect({ ...useStreamingDeviceProfileStore.getState().deviceProfile, Id: '' }).toEqual({
			...getDeviceProfile('low' as StreamingQuality, 'stream'),
			Id: '',
		})
	})

	it('re-applies volume to the current track when normalization is toggled', async () => {
		const setVolume = TrackPlayer.setVolume as ReturnType<typeof mock>
		const track = {
			id: 't',
			title: 't',
			artist: 'a',
			album: 'b',
			url: '',
			extraPayload: { item: JSON.stringify({ NormalizationGain: -7.2 }) },
			duration: 1,
		}
		usePlayerQueueStore.setState({ queue: [track as never], currentIndex: 0 })
		setVolume.mockClear()

		await usePlayerSettingsStore.getState().setEnableAudioNormalization(true)
		expect(setVolume).toHaveBeenLastCalledWith(Math.pow(10, -7.2 / 20) * 100)

		await usePlayerSettingsStore.getState().setEnableAudioNormalization(false)
		expect(setVolume).toHaveBeenLastCalledWith(100)

		usePlayerQueueStore.setState({ queue: [], currentIndex: undefined })
		setVolume.mockClear()
		await usePlayerSettingsStore.getState().setEnableAudioNormalization(true)
		expect(setVolume).not.toHaveBeenCalled()
	})

	it('persists normalization and badge settings', async () => {
		await usePlayerSettingsStore.getState().setEnableAudioNormalization(true)
		usePlayerSettingsStore.getState().setDisplayAudioQualityBadge(true)
		const persisted = JSON.parse(storage.getString('player-settings-storage') as string)
		expect(persisted.state).toMatchObject({
			enableAudioNormalization: true,
			displayAudioQualityBadge: true,
		})
	})

	it('configures the player before updating the lookahead', async () => {
		let lookaheadAtConfigure: number | undefined
		configure.mockImplementationOnce(async () => {
			lookaheadAtConfigure = usePlayerSettingsStore.getState().lookahead
		})
		await usePlayerSettingsStore.getState().setLookahead(7)
		expect(configure).toHaveBeenCalledWith({ lookaheadCount: 7 })
		expect(lookaheadAtConfigure).toBe(3)
		expect(usePlayerSettingsStore.getState().lookahead).toBe(7)
	})
})

describe('usage settings store', () => {
	it('has the upstream defaults', () => {
		expect(useUsageSettingsStore.getState()).toMatchObject({
			downloadQuality: 'original',
			autoDownload: false,
		})
	})

	it('re-derives the download device profile when the quality changes', () => {
		useUsageSettingsStore.getState().setDownloadQuality('medium' as StreamingQuality)
		expect({ ...useDownloadingDeviceProfileStore.getState().deviceProfile, Id: '' }).toEqual({
			...getDeviceProfile('medium' as StreamingQuality, 'download'),
			Id: '',
		})
		const persisted = JSON.parse(storage.getString('usage-settings-storage') as string)
		expect(persisted.state.downloadQuality).toBe('medium')
	})

	it('persists autoDownload', () => {
		useUsageSettingsStore.getState().setAutoDownload(true)
		const persisted = JSON.parse(storage.getString('usage-settings-storage') as string)
		expect(persisted.state.autoDownload).toBe(true)
	})
})
