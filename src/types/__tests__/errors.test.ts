import { describe, expect, it } from 'bun:test'
import HTTPS, { HTTP } from '../../constants/protocols'
import {
	ApiNotAvailableError,
	ServerAddressNotAvailableError,
	UserNotAvailableError,
} from '../errors'

describe('errors and protocols', () => {
	it('keeps upstream messages and names', () => {
		const cases = [
			[
				new ApiNotAvailableError(),
				'API client instance not available',
				'ApiNotAvailableError',
			],
			[new UserNotAvailableError(), 'User instance not available', 'UserNotAvailableError'],
			[
				new ServerAddressNotAvailableError(),
				'Server Address not available',
				'ServerAddressNotAvailableError',
			],
		] as const
		for (const [error, message, name] of cases) {
			expect(error).toBeInstanceOf(Error)
			expect(error.message).toBe(message)
			expect(error.name).toBe(name)
		}
	})

	it('keeps protocol prefixes', () => {
		expect(HTTPS).toBe('https://')
		expect(HTTP).toBe('http://')
	})
})
