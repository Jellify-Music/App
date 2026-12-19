import { dehydrate, QueryClient } from '@tanstack/react-query'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { App } from '../App'
import { queryClient } from '../api/client'
import { storage } from '../constants/storage'
import { QueryKeys } from '../enums/query-keys'

const CACHE_KEY = 'REACT_QUERY_OFFLINE_CACHE'

describe('PersistQueryClientProvider', () => {
	it('writes the query cache to MMKV while the app is mounted', async () => {
		storage.remove(CACHE_KEY)
		const { unmount } = await render(<App />)
		let attempt = 0
		await waitFor(
			() => {
				queryClient.setQueryData(
					[QueryKeys.RecentlyPlayed],
					[{ Id: `persist-probe-${attempt++}` }],
				)
				expect(storage.getString(CACHE_KEY)).toContain('persist-probe')
			},
			{ timeout: 8000 },
		)
		unmount()
		queryClient.clear()
		storage.remove(CACHE_KEY)
	}, 20000)

	it('restores a cache left in MMKV by a previous launch into the app query client', async () => {
		queryClient.clear()
		const previous = new QueryClient()
		previous.setQueryData([QueryKeys.Libraries], ['restored-lib'])
		storage.set(
			CACHE_KEY,
			JSON.stringify({
				buster: '',
				timestamp: Date.now(),
				clientState: dehydrate(previous),
			}),
		)
		const { unmount } = await render(<App />)
		await waitFor(() =>
			expect(queryClient.getQueryData([QueryKeys.Libraries])).toEqual(['restored-lib']),
		)
		unmount()
		queryClient.clear()
		storage.remove(CACHE_KEY)
	}, 20000)
})
