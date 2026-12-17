import { describe, expect, it } from 'nitro-ui-harness'
import { QueryClient, dehydrate } from '@tanstack/react-query'
import {
	persistQueryClientRestore,
	persistQueryClientSave,
} from '@tanstack/react-query-persist-client'
import { storage } from '../../../constants/storage'
import QueryPersistenceConfig from '../../querying/persistence.config'
import { QueryKeys } from '../../../enums/query-keys'

const CACHE_KEY = 'REACT_QUERY_OFFLINE_CACHE'

describe('query cache persistence', () => {
	it('restores a persisted cache into a fresh client under the default storage key', async () => {
		storage.remove(CACHE_KEY)
		const first = new QueryClient()
		first.setQueryData([QueryKeys.RecentlyPlayed], [{ Id: 'a' }])
		first.setQueryData([QueryKeys.Libraries], ['lib'])
		await persistQueryClientSave({
			queryClient: first,
			persister: QueryPersistenceConfig.persister,
			dehydrateOptions: { shouldDehydrateQuery: () => true },
		})
		expect(storage.contains(CACHE_KEY)).toBe(true)
		expect(dehydrate(first).queries.length).toBe(2)

		const second = new QueryClient()
		await persistQueryClientRestore({ queryClient: second, ...QueryPersistenceConfig })
		expect(second.getQueryData([QueryKeys.RecentlyPlayed])).toEqual([{ Id: 'a' }])
		expect(second.getQueryData([QueryKeys.Libraries])).toEqual(['lib'])
		storage.remove(CACHE_KEY)
	})
})
