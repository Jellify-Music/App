import { describe, expect, it, mock } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import {
	persistQueryClientSubscribe,
	type persistQueryClientSave,
} from '@tanstack/react-query-persist-client'
import { persistQueryClientSubscribeThrottled } from '../../PersistQueryClient/subscribe'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function setup(interval: number) {
	const queryClient = new QueryClient()
	const save = mock(async () => {}) as unknown as typeof persistQueryClientSave
	const options = { queryClient, persister: {} as never }
	const unsubscribe = persistQueryClientSubscribeThrottled(options, save, interval)
	return { queryClient, save, unsubscribe }
}

const persisterMock = () => ({
	persistClient: mock(async () => {}),
	restoreClient: async () => undefined,
	removeClient: async () => {},
})

describe('persistQueryClientSubscribeThrottled', () => {
	it('dehydrates the cache once where the library subscription dehydrates it for every row query', async () => {
		const rows = 50
		const eager = persisterMock()
		const eagerClient = new QueryClient()
		const stopEager = persistQueryClientSubscribe({
			queryClient: eagerClient,
			persister: eager,
		})
		for (let i = 0; i < rows; i++) eagerClient.setQueryData(['row', i], i)
		await wait(20)
		stopEager()

		const throttled = persisterMock()
		const throttledClient = new QueryClient()
		const stopThrottled = persistQueryClientSubscribeThrottled(
			{ queryClient: throttledClient, persister: throttled },
			undefined,
			10,
		)
		for (let i = 0; i < rows; i++) throttledClient.setQueryData(['row', i], i)
		await wait(60)
		stopThrottled()

		expect(eager.persistClient.mock.calls.length).toBeGreaterThanOrEqual(rows)
		expect(throttled.persistClient.mock.calls.length).toBe(1)
	})

	it('saves once for a burst of cache events in the same tick', async () => {
		const { queryClient, save, unsubscribe } = setup(20)
		for (let i = 0; i < 50; i++) queryClient.setQueryData(['row', i], i)
		expect(save).not.toHaveBeenCalled()
		await wait(60)
		expect(save).toHaveBeenCalledTimes(1)
		unsubscribe()
	})

	it('saves the cache as it is when the timer fires, at most once per interval', async () => {
		const { queryClient, save, unsubscribe } = setup(80)
		queryClient.setQueryData(['a'], 1)
		await wait(20)
		expect(save).toHaveBeenCalledTimes(1)
		queryClient.setQueryData(['b'], 2)
		queryClient.setQueryData(['c'], 3)
		await wait(20)
		expect(save).toHaveBeenCalledTimes(1)
		await wait(120)
		expect(save).toHaveBeenCalledTimes(2)
		unsubscribe()
	})

	it('saves mutation cache changes too and stops after unsubscribe', async () => {
		const { queryClient, save, unsubscribe } = setup(10)
		queryClient.getMutationCache().build(queryClient, { mutationFn: async () => 1 })
		await wait(40)
		expect(save).toHaveBeenCalledTimes(1)
		unsubscribe()
		queryClient.setQueryData(['late'], 1)
		await wait(40)
		expect(save).toHaveBeenCalledTimes(1)
	})
})
