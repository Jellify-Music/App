import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const options: { current: Record<string, unknown> } = { current: {} }
const actualQuery = await import('@tanstack/react-query')
mock.module('@tanstack/react-query', () => ({
	...actualQuery,
	useQuery: (config: Record<string, unknown>) => {
		options.current = config
		return config
	},
}))

const { queryClient } = await import('../../../client')
const { storage } = await import('../../../../constants/storage')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { default: useGetQuickConnectState } = await import('../../../queries/quickconnect')
const { QuickConnectQueryKey } = await import('../../../queries/quickconnect/keys')
const authenticationApi = await import('@jellyfin/sdk/lib/utils/api')

beforeEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined }, false)
	queryClient.clear()
	storage.clearAll()
})

describe('quick connect state query', () => {
	it('keys the query by secret', () => {
		expect(QuickConnectQueryKey('abc')).toEqual(['QUICK_CONNECT_STATE', 'abc'])
	})

	it('is disabled without a server', () => {
		useGetQuickConnectState('abc')
		expect(options.current.enabled).toBe(false)
	})

	it('is disabled without a secret', () => {
		useJellifyStore.getState().setServer({
			url: 'https://a.b/',
			address: 'a.b',
			publicSystemInfo: {},
		})
		useGetQuickConnectState('')
		expect(options.current.enabled).toBe(false)
	})

	it('never caches and reads the state of the secret with the abort signal', async () => {
		useJellifyStore.getState().setServer({
			url: 'https://a.b/',
			address: 'a.b',
			publicSystemInfo: {},
		})
		const getQuickConnectState = mock(async () => ({ data: { Authenticated: false } }))
		spyOn(authenticationApi, 'getAuthenticationApi').mockReturnValue({
			getQuickConnectState,
		} as never)

		useGetQuickConnectState('abc')

		expect(options.current.enabled).toBe(true)
		expect(options.current.gcTime).toBe(0)
		expect(options.current.staleTime).toBe(0)
		expect(options.current.queryKey).toEqual(['QUICK_CONNECT_STATE', 'abc'])
		const signal = new AbortController().signal
		await (options.current.queryFn as (context: { signal: AbortSignal }) => Promise<unknown>)({
			signal,
		})
		expect(getQuickConnectState).toHaveBeenCalledWith({ secret: 'abc' }, { signal })
	})
})
