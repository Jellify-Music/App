import { describe, expect, it, mock } from 'bun:test'
import type { Api } from '@jellyfin/sdk'
import { QueryClient } from '@tanstack/react-query'
import { betterJellifyInfoQuery, fetchBetterJellifyInfo } from '../../../queries/better-jellify'
import QueryPersistenceConfig from '../../../../configs/querying/persistence.config'

const apiAnswering = (get: (url: string, config: unknown) => Promise<unknown>) => {
	const fetch = mock(get)
	const api = {
		basePath: 'http://server:8096',
		authorizationHeader: 'MediaBrowser Token="t"',
		axiosInstance: { get: fetch },
	} as unknown as Api
	return { api, fetch }
}

const httpError = (status: number) =>
	Object.assign(new Error(`Request failed with status code ${status}`), { response: { status } })

describe('fetchBetterJellifyInfo', () => {
	it('returns the version and features the plugin reports', async () => {
		const { api, fetch } = apiAnswering(() =>
			Promise.resolve({
				data: { Version: '0.2.0.0', Features: ['NewMusic', 'LetterIndex'] },
			}),
		)
		expect(await fetchBetterJellifyInfo(api)).toEqual({
			Version: '0.2.0.0',
			Features: ['NewMusic', 'LetterIndex'],
		})
		const [url, config] = fetch.mock.calls[0] as [string, { headers: unknown }]
		expect(url).toBe('http://server:8096/BetterJellify/Info')
		expect(config.headers).toEqual({ Authorization: 'MediaBrowser Token="t"' })
	})

	it('returns null on a server without the plugin', async () => {
		const { api } = apiAnswering(() => Promise.reject(httpError(404)))
		expect(await fetchBetterJellifyInfo(api)).toBeNull()
	})

	it('returns null for an answer it cannot use, and drops features that are not names', async () => {
		const { api: html } = apiAnswering(() => Promise.resolve({ data: '<html>' }))
		expect(await fetchBetterJellifyInfo(html)).toBeNull()

		const { api } = apiAnswering(() =>
			Promise.resolve({ data: { Version: '0.3.0.0', Features: ['LetterIndex', 7, null] } }),
		)
		expect(await fetchBetterJellifyInfo(api)).toEqual({
			Version: '0.3.0.0',
			Features: ['LetterIndex'],
		})
	})

	it('fails on other errors, so they are not kept as "no plugin"', async () => {
		const { api: down } = apiAnswering(() => Promise.reject(httpError(503)))
		await expect(fetchBetterJellifyInfo(down)).rejects.toThrow('503')

		const { api: offline } = apiAnswering(() =>
			Promise.reject(new Error('Network request failed')),
		)
		await expect(fetchBetterJellifyInfo(offline)).rejects.toThrow('Network request failed')
	})
})

describe('betterJellifyInfoQuery', () => {
	it('asks once per server for each launch, and only once signed in', () => {
		const query = betterJellifyInfoQuery('http://server:8096', true)
		expect(query.queryKey).toEqual(['BETTER_JELLIFY_INFO', 'http://server:8096'])
		expect(query.enabled).toBe(true)
		expect(query.staleTime).toBe(Infinity)
		expect(betterJellifyInfoQuery('http://server:8096', false).enabled).toBe(false)
		expect(betterJellifyInfoQuery(undefined, true).enabled).toBe(false)
	})

	it('is not saved to disk, so the next launch asks again', async () => {
		const client = new QueryClient()
		const {
			queryFn: _,
			enabled: __,
			...options
		} = betterJellifyInfoQuery('http://server:8096', true)
		await client.query({ ...options, queryFn: () => null })
		const saved = QueryPersistenceConfig.dehydrateOptions!.shouldDehydrateQuery!
		expect(saved(client.getQueryCache().find({ queryKey: options.queryKey })!)).toBe(false)
	})
})
