import { beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { storage } = await import('../../../constants/storage')
const { queryClient } = await import('../../../api/client')
const { PublicServerInfoQueryKey } = await import('../../../api/queries/public-server-info/keys')
const { default: useJellifyStore } = await import('../../auth')
const { getApi } = await import('../../auth/utils')

const publicSystemInfo = { ServerName: 'Test', Version: '10.10.0' }
const server = { url: 'https://a.b/', address: 'a.b' }
const user = { id: 'u1', name: 'jerry', accessToken: 'tok' }
const library = { musicLibraryId: 'lib1' }

beforeEach(() => {
	useJellifyStore.setState(
		{ server: undefined, user: undefined, library: undefined, migratedToNitroPlayer: false },
		false,
	)
	queryClient.clear()
	storage.clearAll()
})

describe('setServer', () => {
	it('stores only url and address and seeds the public server info query', () => {
		useJellifyStore.getState().setServer({ ...server, publicSystemInfo })

		expect(useJellifyStore.getState().server).toEqual(server)
		expect(queryClient.getQueryData(PublicServerInfoQueryKey(server))).toEqual(publicSystemInfo)
		expect(PublicServerInfoQueryKey(server)).toEqual(['PUBLIC_SERVER_INFO', 'https://a.b/'])
	})

	it('removes the public server info query when cleared', () => {
		useJellifyStore.getState().setServer({ ...server, publicSystemInfo })
		useJellifyStore.getState().setServer(undefined)

		expect(useJellifyStore.getState().server).toBeUndefined()
		expect(queryClient.getQueryData(PublicServerInfoQueryKey(server))).toBeUndefined()
	})

	it('clears without a current server', () => {
		useJellifyStore.getState().setServer(undefined)
		expect(useJellifyStore.getState().server).toBeUndefined()
	})
})

describe('persistence', () => {
	it('writes the whole state under jellify-context-storage', () => {
		const { setServer, setUser, setLibrary } = useJellifyStore.getState()
		setServer({ ...server, publicSystemInfo })
		setUser(user)
		setLibrary(library)

		expect(JSON.parse(storage.getString('jellify-context-storage')!)).toEqual({
			state: { server, user, library, migratedToNitroPlayer: false },
			version: 0,
		})
	})

	it('rehydrates from the persisted value', async () => {
		storage.set(
			'jellify-context-storage',
			JSON.stringify({
				state: { server, user, library, migratedToNitroPlayer: true },
				version: 0,
			}),
		)
		await useJellifyStore.persist.rehydrate()

		const state = useJellifyStore.getState()
		expect(state.server).toEqual(server)
		expect(state.user).toEqual(user)
		expect(state.library).toEqual(library)
		expect(state.migratedToNitroPlayer).toBe(true)
	})
})

describe('getApi', () => {
	it('is undefined without a server', () => {
		expect(getApi()).toBeUndefined()
	})

	it('creates an api with an empty access token when there is no user', () => {
		useJellifyStore.getState().setServer({ ...server, publicSystemInfo })
		expect(getApi()?.accessToken).toBe('')
	})

	it('uses the signed in user token', () => {
		useJellifyStore.getState().setServer({ ...server, publicSystemInfo })
		useJellifyStore.getState().setUser(user)
		expect(getApi()?.accessToken).toBe('tok')
	})
})
