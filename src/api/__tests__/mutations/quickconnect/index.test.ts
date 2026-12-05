import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const navigate = mock(() => {})
mock.module('nitro-ui-navigation', () => ({ useNavigation: () => ({ navigate }) }))

const setUser = mock(() => {})
const actualAuth = await import('../../../../stores/auth')
mock.module('../../../../stores/auth', () => ({
	...actualAuth,
	useJellifyUser: () => [undefined, setUser],
}))

const actualQuery = await import('@tanstack/react-query')
mock.module('@tanstack/react-query', () => ({
	...actualQuery,
	useMutation: (options: unknown) => options,
}))

const { queryClient } = await import('../../../client')
const { storage } = await import('../../../../constants/storage')
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { default: useAuthenticateWithQuickConnect, useInitiateQuickConnect } =
	await import('../../../mutations/quickconnect')
const { default: Toast } = await import('../../../../components/Toast/toast-ref')
const authenticationApi = await import('@jellyfin/sdk/lib/utils/api')
const { Haptics } = await import('../../../../configs/haptics.config')

type InitiateOptions = {
	mutationFn: () => Promise<unknown>
	onSuccess: (result: { data: { Code?: string } }) => Promise<unknown>
	onError: (error: Error) => Promise<void>
}

type AuthenticateOptions = {
	mutationFn: (secret: string) => Promise<unknown>
	onSuccess: (result: unknown) => Promise<void>
	onError: (error: Error) => Promise<void>
	retry: number
	gcTime: number
}

const serverParams = { url: 'https://a.b/', address: 'a.b', publicSystemInfo: {} }

beforeEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined }, false)
	queryClient.clear()
	storage.clearAll()
	navigate.mockClear()
	setUser.mockClear()
	spyOn(console, 'log').mockImplementation(() => {})
	spyOn(console, 'error').mockImplementation(() => {})
	spyOn(Haptics, 'error').mockImplementation(() => {})
})

describe('useInitiateQuickConnect', () => {
	it('rejects without an api client', async () => {
		const options = useInitiateQuickConnect() as unknown as InitiateOptions
		await expect(options.mutationFn()).rejects.toThrow('API client is not initialized')
	})

	it('initiates through the authentication api', async () => {
		useJellifyStore.getState().setServer(serverParams)
		const response = { data: { Secret: 's', Code: '123456' } }
		const initiateQuickConnect = mock(async () => response)
		spyOn(authenticationApi, 'getAuthenticationApi').mockReturnValue({
			initiateQuickConnect,
		} as never)
		const options = useInitiateQuickConnect() as unknown as InitiateOptions
		expect(await options.mutationFn()).toBe(response)
		expect(await options.onSuccess(response)).toEqual(response.data)
	})

	it('shows the initiate error toast', async () => {
		const show = spyOn(Toast, 'show').mockImplementation(() => {})
		const options = useInitiateQuickConnect() as unknown as InitiateOptions
		await options.onError(new Error('Request failed with status code 401'))
		expect(show).toHaveBeenCalledWith(
			expect.objectContaining({
				type: 'error',
				text1: 'Unable to initiate Quick Connect',
				text2: 'Request failed with status code 401',
			}),
		)
	})
})

describe('useAuthenticateWithQuickConnect', () => {
	const options = () => useAuthenticateWithQuickConnect() as unknown as AuthenticateOptions

	it('does not retry and does not cache', () => {
		expect(options().retry).toBe(0)
		expect(options().gcTime).toBe(0)
	})

	it('authenticates with the secret', async () => {
		useJellifyStore.getState().setServer(serverParams)
		const authenticateWithQuickConnect = mock(async () => ({ data: {}, status: 200 }))
		spyOn(authenticationApi, 'getAuthenticationApi').mockReturnValue({
			authenticateWithQuickConnect,
		} as never)
		await options().mutationFn('secret')
		expect(authenticateWithQuickConnect).toHaveBeenCalledWith({
			quickConnectDto: { Secret: 'secret' },
		})
	})

	it('rejects an empty result', async () => {
		await expect(options().onSuccess(undefined)).rejects.toThrow(
			'Authentication result was empty',
		)
	})

	it('rejects an error status or a missing token', async () => {
		await expect(
			options().onSuccess({ status: 401, data: { AccessToken: 't', User: {} } }),
		).rejects.toThrow('Invalid Secret')
		await expect(options().onSuccess({ status: 200, data: { User: {} } })).rejects.toThrow(
			'Invalid Secret',
		)
	})

	it('rejects a result without a user', async () => {
		await expect(
			options().onSuccess({ status: 200, data: { AccessToken: 't' } }),
		).rejects.toThrow('Unable to login')
		expect(setUser).not.toHaveBeenCalled()
	})

	it('stores the user and opens the tabs', async () => {
		await options().onSuccess({
			status: 200,
			data: { AccessToken: 'token', User: { Id: 'id', Name: 'demo' } },
		})
		expect(setUser).toHaveBeenCalledWith({ id: 'id', name: 'demo', accessToken: 'token' })
		expect(navigate).toHaveBeenCalledWith('Tabs')
	})

	it('shows the sign in error toast', async () => {
		const show = spyOn(Toast, 'show').mockImplementation(() => {})
		await options().onError(new Error('Invalid Secret'))
		expect(show).toHaveBeenCalledWith(
			expect.objectContaining({
				type: 'error',
				text1: 'Unable to sign in with Quick Connect',
				text2: 'Invalid Secret',
			}),
		)
	})
})
