import { describe, expect, it } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import QueryPersistenceConfig from '../../querying/persistence.config'

describe('QueryPersistenceConfig', () => {
	it('saves finished queries, except those marked as memory-only', async () => {
		const client = new QueryClient()
		await client.query({ queryKey: ['kept'], queryFn: () => 1 })
		await client.query({
			queryKey: ['memory'],
			queryFn: () => 2,
			meta: { persist: false },
		})
		const shouldDehydrate = QueryPersistenceConfig.dehydrateOptions!.shouldDehydrateQuery!
		const cache = client.getQueryCache()
		expect(shouldDehydrate(cache.find({ queryKey: ['kept'] })!)).toBe(true)
		expect(shouldDehydrate(cache.find({ queryKey: ['memory'] })!)).toBe(false)
	})
})
