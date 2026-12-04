import { useStreamingDeviceProfileStore } from '../../../profile'
import { getDeviceProfile } from '../../../../utils/audio/device-profiles'
import type { PlayerSettingsStoreSet } from '../types'
import type { PlayerSettingsStore } from '../types'
import { configureNitroPlayer } from '../../../../services/player'

export const setStreamingQuality =
	(set: PlayerSettingsStoreSet): PlayerSettingsStore['setStreamingQuality'] =>
	(streamingQuality) => {
		set({ streamingQuality })
		useStreamingDeviceProfileStore
			.getState()
			.setDeviceProfile(getDeviceProfile(streamingQuality, 'stream'))
	}

/**
 * Sets whether or not to perform audio normalization on
 * tracks.
 *
 * @param enabled Whether to enable Audio Normalization
 */
export const setEnableAudioNormalization =
	(set: PlayerSettingsStoreSet): PlayerSettingsStore['setEnableAudioNormalization'] =>
	async (enabled) => {
		set({ enableAudioNormalization: enabled })
	}

export const setLookahead =
	(set: PlayerSettingsStoreSet): PlayerSettingsStore['setLookahead'] =>
	async (lookahead) => {
		await configureNitroPlayer({
			lookaheadCount: lookahead,
		})

		set({ lookahead })
	}
