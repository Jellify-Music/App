import { describe, expect, it } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { queryClient } from '../client'
import { QueryAges } from '../../constants/durations'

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

describe('queryClient retry behaviour', () => {
	const run = async (error: Error) => {
		let attempts = 0
		const client = new QueryClient({
			defaultOptions: {
				queries: { ...queryClient.getDefaultOptions().queries, retryDelay: 0 },
			},
		})
		await client
			.fetchQuery({
				queryKey: ['retry-count'],
				queryFn: () => {
					attempts++
					throw error
				},
			})
			.catch(() => {})
		return attempts
	}

	it('makes 4 attempts for a failing request', async () => {
		expect(await run(new Error('Request failed with status code 500'))).toBe(4)
	})

	it('retries the adapter timeout message because the check is case sensitive', async () => {
		expect(await run(new Error('timeout of 15000ms exceeded'))).toBe(4)
	})

	it('makes a single attempt for a Network Error', async () => {
		expect(await run(new Error('Network Error'))).toBe(1)
	})
})
