import { describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { getSessionApi } from '@jellyfin/sdk/lib/utils/api'
import AXIOS_INSTANCE from '../../../../../configs/networking/axios.config'
import { MONOCHROME_ICON_URL } from '../../../../../configs/config'
import { getDeviceProfile } from '../../../../../utils/audio/device-profiles'
import { StreamingQuality } from '../../../../../enums/audio-quality'
import { JellyfinInfo } from '../../../../info'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

describe('capabilities reporting against the local fixture server', () => {
	it('posts full capabilities with the streaming device profile', async () => {
		const anonymous = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(anonymous).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		const api = JellyfinInfo.createApi(SERVER, data.AccessToken!, AXIOS_INSTANCE)
		const response = await getSessionApi(api).postFullCapabilities({
			clientCapabilitiesDto: {
				IconUrl: MONOCHROME_ICON_URL,
				DeviceProfile: getDeviceProfile(StreamingQuality.Original, 'stream'),
			},
		})
		expect(response.status).toBe(204)
	})
})
