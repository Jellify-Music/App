import { describe, expect, it, mock } from 'bun:test'
import type { DeviceProfile } from '@jellyfin/sdk/lib/generated-client/models'
import { Cast, type TrackItem } from 'nitro-ui-player'

const fetchMediaInfo = mock(async (_profile: DeviceProfile, itemId: string) => ({
	PlaySessionId: `session-${itemId}`,
	MediaSources: [{ Id: itemId }],
}))

mock.module('../../../../api/queries/media/utils', () => ({ fetchMediaInfo }))

mock.module('../../../../stores/auth/utils', () => ({
	getApi: () => ({
		basePath: 'http://127.0.0.1:8096',
		accessToken: 'token',
		configuration: { basePath: 'http://127.0.0.1:8096' },
	}),
}))

const { CAST_DEVICE_PROFILE } = await import('../../../../utils/audio/device-profiles')
const { updateCastTrackMediaInfo } = await import('../../../cast/utils/track-media-info')

describe('Cast URL resolution', () => {
	it('posts PlaybackInfo with the Cast device profile', async () => {
		const track = {
			id: 'cast-profile-item',
			url: '',
			duration: 1,
			extraPayload: { item: JSON.stringify({ Id: 'cast-profile-item' }) },
		} as unknown as TrackItem

		await updateCastTrackMediaInfo([track])

		expect(fetchMediaInfo).toHaveBeenCalledTimes(1)
		expect(fetchMediaInfo.mock.calls[0]![0]).toBe(CAST_DEVICE_PROFILE)
		expect(CAST_DEVICE_PROFILE.Name).toBe('Original Quality Audio Cast')
		expect(Cast.setCastUrls).toHaveBeenCalledWith({
			'cast-profile-item':
				'http://127.0.0.1:8096/Audio/cast-profile-item/stream?playSessionId=session-cast-profile-item&startTimeTicks=0&static=true&api_key=token',
		})
	})
})
