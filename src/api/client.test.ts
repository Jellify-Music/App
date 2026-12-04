import { describe, expect, it } from 'bun:test'
import { queryClient } from './client'
import { QueryAges } from '../constants/durations'

const retry = queryClient.getDefaultOptions().queries!.retry as (
	failureCount: number,
	error: Error,
) => boolean

describe('queryClient defaults', () => {
	it('never garbage collects and goes stale after 12 hours', () => {
		const options = queryClient.getDefaultOptions().queries!
		expect(options.gcTime).toBe(Infinity)
		expect(options.staleTime).toBe(43_200_000)
		expect(options.staleTime).toBe(QueryAges.OneDay / 2)
	})

	it('does not retry network errors or timeouts', () => {
		expect(retry(0, new Error('Network Error'))).toBe(false)
		expect(retry(1, new Error('Request Timeout'))).toBe(false)
	})

	it('retries other errors until the failure count exceeds two', () => {
		const error = new Error('500')
		expect(retry(0, error)).toBe(true)
		expect(retry(1, error)).toBe(true)
		expect(retry(2, error)).toBe(true)
		expect(retry(3, error)).toBe(false)
	})
})
