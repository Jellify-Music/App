import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const actualQuery = await import('@tanstack/react-query')
mock.module('@tanstack/react-query', () => ({
	...actualQuery,
	useMutation: (options: unknown) => options,
}))

mock.module('../../../queries/public-server-info', () => ({
	usePublicServerInfo: () => ({ data: { ServerName: 'Home' } }),
}))

const actualStore = await import('../../../../stores/auth')
mock.module('../../../../stores/auth', () => ({
	...actualStore,
	useApi: () => undefined,
	useJellifyUser: () => [
		actualStore.default.getState().user,
		actualStore.default.getState().setUser,
	],
}))

const { default: useJellifyStore } = await import('../../../../stores/auth')
const { default: useAuthenticateUserByName } = await import('../../../mutations/authentication')
const { LoggingContext } = await import('../../../../utils/logging')
const { storage } = await import('../../../../constants/storage')

type Options = {
	retry: number
	gcTime: number
	onSuccess: (result: unknown) => void
	onError: (error: Error) => void
}

beforeEach(() => {
	useJellifyStore.setState({ server: undefined, user: undefined, library: undefined }, false)
	storage.clearAll()
})

const options = (onSuccess?: () => void) =>
	useAuthenticateUserByName({ onSuccess }) as unknown as Options

describe('useAuthenticateUserByName', () => {
	it('does not retry or cache the mutation', () => {
		const { retry, gcTime } = options()
		expect(retry).toBe(0)
		expect(gcTime).toBe(0)
	})

	it('stores the signed in user and calls onSuccess', () => {
		const onSuccess = mock()
		options(onSuccess).onSuccess({
			AccessToken: 'token',
			User: { Id: 'user-id', Name: 'demo' },
		})
		expect(useJellifyStore.getState().user).toEqual({
			id: 'user-id',
			name: 'demo',
			accessToken: 'token',
		})
		expect(onSuccess).toHaveBeenCalledTimes(1)
	})

	it('reports a failed sign in without storing a user', () => {
		const capture = spyOn(console, 'error').mockImplementation(() => {})
		const error = new Error('Invalid credentials')
		options().onError(error)
		expect(useJellifyStore.getState().user).toBeUndefined()
		expect(capture).toHaveBeenCalledWith(
			`Captured Error [${LoggingContext.Authentication}]:`,
			'Unable to sign in to server',
			error,
		)
		capture.mockRestore()
	})
})
