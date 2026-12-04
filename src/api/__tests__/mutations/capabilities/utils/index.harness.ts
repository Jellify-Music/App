import { describe, expect, it } from 'nitro-ui-harness'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getSessionApi } from '@jellyfin/sdk/lib/utils/api'
import AXIOS_INSTANCE from '../../../../../configs/networking/axios.config'
import { MONOCHROME_ICON_URL } from '../../../../../configs/config'
import { getDeviceProfile } from '../../../../../utils/audio/device-profiles'
import { StreamingQuality } from '../../../../../enums/audio-quality'
import { JellyfinInfo } from '../../../../info'

describe('capabilities reporting against jellyfin.jellify.app', () => {
	it('posts full capabilities with the streaming device profile', async () => {
		const anonymous = JellyfinInfo.createApi(
			'https://jellyfin.jellify.app',
			undefined,
			AXIOS_INSTANCE,
		)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'jerry', Pw: '' },
		})
		const api = JellyfinInfo.createApi(
			'https://jellyfin.jellify.app',
			data.AccessToken!,
			AXIOS_INSTANCE,
		)
		const response = await getSessionApi(api).postFullCapabilities({
			clientCapabilitiesDto: {
				IconUrl: MONOCHROME_ICON_URL,
				DeviceProfile: getDeviceProfile(StreamingQuality.Original, 'stream'),
			},
		})
		expect(response.status).toBe(204)
	})
})
