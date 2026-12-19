import { describe, expect, it } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api'
import { getAuthenticationApi } from '@jellyfin/sdk/lib/utils/api/authentication-api'
import { AxiosError } from 'axios'
import AXIOS_INSTANCE from '../../configs/networking/axios.config'
import { JellyfinInfo } from '../info'

const ADDRESS = Platform.OS === 'android' ? '10.0.2.2:8096' : '127.0.0.1:8096'
const SERVER = `http://${ADDRESS}`

describe('Jellyfin client over native fetch', () => {
	it('reads public system info', async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getSystemApi(api).getPublicSystemInfo()
		expect(typeof data.ServerName).toBe('string')
		expect(typeof data.Version).toBe('string')
	})

	it('authenticates by name with an empty password', async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const { data } = await getAuthenticationApi(api).authenticateUserByName({
			authenticateUserByName: { Username: 'demo', Pw: '' },
		})
		expect(data.User?.Name).toBe('demo')
		expect(typeof data.AccessToken).toBe('string')
	})

	it('maps a 404 to ERR_BAD_REQUEST', async () => {
		const api = JellyfinInfo.createApi(SERVER, undefined, AXIOS_INSTANCE)
		const error = await api.axiosInstance
			.get(`${SERVER}/Items/00000000000000000000000000000000/DoesNotExist`)
			.catch((e: unknown) => e)
		expect(error).toBeInstanceOf(AxiosError)
		expect((error as AxiosError).code).toBe(AxiosError.ERR_BAD_REQUEST)
		expect((error as AxiosError).message).toBe('Request failed with status code 404')
	})
})
