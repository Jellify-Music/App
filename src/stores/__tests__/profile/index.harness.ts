import { afterAll, describe, expect, it } from 'nitro-ui-harness'
import { storage } from '../../../constants/storage'
import { StreamingQuality } from '../../../enums/audio-quality'
import { getDeviceProfile } from '../../../utils/audio/device-profiles'
import { useDownloadingDeviceProfileStore, useStreamingDeviceProfileStore } from '../../profile'

const STREAMING_KEY = 'streaming-device-profile-storage'
const DOWNLOADING_KEY = 'downloading-device-profile-storage'

describe('device profile stores on native MMKV', () => {
	const previous = {
		streaming: storage.getString(STREAMING_KEY),
		downloading: storage.getString(DOWNLOADING_KEY),
	}

	afterAll(async () => {
		if (previous.streaming === undefined) storage.remove(STREAMING_KEY)
		else storage.set(STREAMING_KEY, previous.streaming)
		if (previous.downloading === undefined) storage.remove(DOWNLOADING_KEY)
		else storage.set(DOWNLOADING_KEY, previous.downloading)
		await useStreamingDeviceProfileStore.persist.rehydrate()
		await useDownloadingDeviceProfileStore.persist.rehydrate()
	})

	it('persists the streaming profile under its upstream key', () => {
		const profile = getDeviceProfile(StreamingQuality.Low, 'stream')
		useStreamingDeviceProfileStore.getState().setDeviceProfile(profile)

		const persisted = JSON.parse(storage.getString(STREAMING_KEY)!)
		expect(persisted.version).toBe(0)
		expect(persisted.state.deviceProfile).toEqual(profile)
	})

	it('persists the downloading profile under its upstream key', () => {
		const profile = getDeviceProfile(StreamingQuality.Low, 'download')
		useDownloadingDeviceProfileStore.getState().setDeviceProfile(profile)

		const persisted = JSON.parse(storage.getString(DOWNLOADING_KEY)!)
		expect(persisted.state.deviceProfile).toEqual(profile)
	})

	it('rehydrates the stored streaming profile', async () => {
		const profile = getDeviceProfile(StreamingQuality.High, 'stream')
		useStreamingDeviceProfileStore.getState().setDeviceProfile(profile)
		const stored = storage.getString(STREAMING_KEY)!
		useStreamingDeviceProfileStore.setState({ deviceProfile: {} })
		storage.set(STREAMING_KEY, stored)
		await useStreamingDeviceProfileStore.persist.rehydrate()

		expect(useStreamingDeviceProfileStore.getState().deviceProfile).toEqual(profile)
	})
})
