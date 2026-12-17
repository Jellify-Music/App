import { describe, expect, it, mock } from 'bun:test'
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const { JellyfinInfo } = await import('../../../../info')
const { default: authenticateUserByName } =
	await import('../../../../mutations/authentication/utils')

function apiResponding(respond: (config: InternalAxiosRequestConfig) => unknown) {
	const adapter: AxiosAdapter = async (config) => {
		const result = respond(config)
		if (result instanceof Error) throw result
		return result as never
	}
	return JellyfinInfo.createApi('https://jellyfin.test', undefined, axios.create({ adapter }))
}

const ok =
	(data: unknown, status = 200) =>
	(config: InternalAxiosRequestConfig) => ({
		data,
		status,
		statusText: '',
		headers: {},
		config,
	})

describe('authenticateUserByName', () => {
	it('posts the username and password to AuthenticateByName', async () => {
		const requests: InternalAxiosRequestConfig[] = []
		const api = apiResponding((config) => {
			requests.push(config)
			return ok({ AccessToken: 'token', User: { Id: 'id', Name: 'demo' } })(config)
		})

		const result = await authenticateUserByName(api, 'demo', '')

		expect(result.AccessToken).toBe('token')
		expect(requests).toHaveLength(1)
		expect(requests[0]!.method).toBe('post')
		expect(requests[0]!.url).toContain('/Users/AuthenticateByName')
		expect(JSON.parse(requests[0]!.data)).toEqual({ Username: 'demo', Pw: '' })
	})

	it('rejects a result without an access token', async () => {
		const api = apiResponding(ok({ User: { Id: 'id' } }))
		await expect(authenticateUserByName(api, 'demo', 'x')).rejects.toThrow(
			'Invalid credentials',
		)
	})

	it('rejects a result without a user', async () => {
		const api = apiResponding(ok({ AccessToken: 'token' }))
		await expect(authenticateUserByName(api, 'demo', 'x')).rejects.toThrow(
			'Invalid credentials',
		)
	})

	it('maps an unauthorized response to invalid credentials', async () => {
		const api = apiResponding((config) => {
			const response = ok({}, 401)(config)
			return new AxiosError(
				'Request failed with status code 401',
				'401',
				config,
				{},
				response,
			)
		})
		await expect(authenticateUserByName(api, 'demo', 'x')).rejects.toThrow(
			'Invalid credentials',
		)
	})

	it('passes other errors through unchanged', async () => {
		const failure = new Error('Network Error')
		const api = apiResponding(() => failure)
		await expect(authenticateUserByName(api, 'demo', 'x')).rejects.toBe(failure)
	})
})
