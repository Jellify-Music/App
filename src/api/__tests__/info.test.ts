import { describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../info')
const { APP_VERSION } = await import('../../configs/env.generated')
const { default: AXIOS_INSTANCE } = await import('../../configs/networking/axios.config')
const { default: useJellifyStore } = await import('../../stores/auth')
const { getApi, getUser, getServer, getLibrary } = await import('../../stores/auth/utils')

describe('JellyfinInfo', () => {
	it('identifies as Jellify with the package.json version and the device identity', () => {
		const api = JellyfinInfo.createApi('https://a.b', 'tok', AXIOS_INSTANCE)
		const header = api.authorizationHeader
		expect(header).toContain('Client="Jellify"')
		expect(header).toContain('Device="Test%20Phone"')
		expect(header).toContain('DeviceId="device-id-1"')
		expect(header).toContain(`Version="${APP_VERSION}"`)
		expect(header).toContain('Token="tok"')
	})
})

describe('auth helpers', () => {
	it('returns undefined without a server', () => {
		useJellifyStore.setState({ server: undefined, user: undefined, library: undefined })
		expect(getApi()).toBeUndefined()
		expect(getUser()).toBeUndefined()
		expect(getServer()).toBeUndefined()
		expect(getLibrary()).toBeUndefined()
	})

	it('creates a new Api per call from the store', () => {
		const user = { id: 'u', name: 'n', accessToken: 'abc' }
		useJellifyStore.setState({ server: { url: 'https://a.b', address: 'a.b' }, user })
		const first = getApi()!
		expect(first.basePath).toBe('https://a.b')
		expect(first.accessToken).toBe('abc')
		expect(getApi()).not.toBe(first)
		expect(getUser()).toEqual(user)
		expect(getServer()).toEqual({ url: 'https://a.b', address: 'a.b' })
	})
})
