import { beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { queryClient } = await import('../../../client')
const { storage } = await import('../../../../constants/storage')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { getPublicServerInfo } = await import('../../../queries/public-server-info')
const { default: fetchPublicServerInfo } = await import('../../../queries/public-server-info/utils')
const { PublicServerInfoQueryKey } = await import('../../../queries/public-server-info/keys')

beforeEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined }, false)
	queryClient.clear()
	storage.clearAll()
})

describe('public server info', () => {
	it('keys the query by server url', () => {
		expect(PublicServerInfoQueryKey({ url: 'https://a.b/', address: 'a.b' })).toEqual([
			'PUBLIC_SERVER_INFO',
			'https://a.b/',
		])
		expect(PublicServerInfoQueryKey()).toEqual(['PUBLIC_SERVER_INFO', undefined])
	})

	it('rejects without an api', async () => {
		await expect(fetchPublicServerInfo()).rejects.toThrow('API client instance not available')
	})

	it('reads the cached info of the current server', () => {
		const info = { ServerName: 'S', Version: '10.10.0' }
		useJellifyStore
			.getState()
			.setServer({ url: 'https://a.b/', address: 'a.b', publicSystemInfo: info })
		expect(getPublicServerInfo()).toEqual(info)
	})
})
