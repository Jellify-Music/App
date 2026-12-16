import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { JellifyUser } from '../../../../types/JellifyUser'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const user = { id: 'user' } as JellifyUser
const fetchUserData = mock(async (..._args: unknown[]): Promise<unknown> => ({}))

let queryClient: QueryClient

mock.module('../../../queries/user-data/utils', () => ({
	__esModule: true,
	default: fetchUserData,
}))

const actualReactQuery = { ...(await import('@tanstack/react-query')) }

mock.module('@tanstack/react-query', () => {
	const actual = actualReactQuery
	return {
		...actual,
		useQuery: (options: ConstructorParameters<typeof QueryObserver>[1]) => {
			const observer = new QueryObserver(queryClient, options)
			const result = observer.getCurrentResult()
			// Subscribing is what mounting does: it fetches when the query is enabled and stale, or
			// always with `refetchOnMount: 'always'`
			if (options.enabled !== false) observer.subscribe(() => {})
			return result
		},
	}
})

const { default: useJellifyStore } = await import('../../../../stores/auth')
const { useIsFavorite } = await import('../../../queries/user-data')
const { default: UserDataQueryKey } = await import('../../../queries/user-data/keys')

const renderIsFavorite = (item: BaseItemDto, refresh = false) => useIsFavorite(item, { refresh })

afterAll(() => {
	mock.module('@tanstack/react-query', () => actualReactQuery)
})

beforeEach(() => {
	useJellifyStore.setState({ user, library: undefined })
	fetchUserData.mockClear()
	queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

describe('useIsFavorite', () => {
	test('uses the item user data without fetching', () => {
		const result = renderIsFavorite({
			Id: 'track',
			UserData: { Key: 'value', IsFavorite: true },
		})

		expect(result.data).toBe(true)
		expect(fetchUserData).not.toHaveBeenCalled()
	})

	test('does not seed the cache from the item user data', () => {
		const result = renderIsFavorite({
			Id: 'rendered',
			UserData: { Key: 'value', IsFavorite: false },
		})

		expect(result.isPending).toBe(false)
		expect(queryClient.getQueryData(UserDataQueryKey(user, 'rendered'))).toBeUndefined()
	})

	test('reflects favorites written to the cache after render', () => {
		const item = { Id: 'track', UserData: { Key: 'value', IsFavorite: false } }
		expect(renderIsFavorite(item).data).toBe(false)

		queryClient.setQueryData(UserDataQueryKey(user, 'track'), { IsFavorite: true })

		expect(renderIsFavorite(item).data).toBe(true)
		expect(fetchUserData).not.toHaveBeenCalled()
	})

	test('prefers cached user data over the item user data', () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'track'), { IsFavorite: true })

		const result = renderIsFavorite({
			Id: 'track',
			UserData: { Key: 'value', IsFavorite: false },
		})

		expect(result.data).toBe(true)
		expect(fetchUserData).not.toHaveBeenCalled()
	})

	test('fetches user data when the item has none', async () => {
		fetchUserData.mockResolvedValueOnce({ IsFavorite: true })

		expect(renderIsFavorite({ Id: 'track' }).isPending).toBe(true)
		await new Promise((resolve) => setTimeout(resolve, 10))

		expect(renderIsFavorite({ Id: 'track' }).data).toBe(true)
		expect(fetchUserData).toHaveBeenCalledWith('track', expect.anything())
	})

	test('treats missing IsFavorite as not favorited', () => {
		const result = renderIsFavorite({ Id: 'track', UserData: { Key: 'value' } })

		expect(result.data).toBe(false)
	})

	test('asks Jellyfin when refresh is set, even for an item that carries user data', async () => {
		fetchUserData.mockResolvedValueOnce({ IsFavorite: true })
		const item = { Id: 'stale', UserData: { Key: 'value', IsFavorite: false } }

		expect(renderIsFavorite(item, true).data).toBe(false)
		await new Promise((resolve) => setTimeout(resolve, 10))

		expect(fetchUserData).toHaveBeenCalledWith('stale', expect.anything())
		expect(renderIsFavorite(item, true).data).toBe(true)
	})

	test('refetches fresh cached user data when refresh is set', async () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'track'), { IsFavorite: false })
		fetchUserData.mockResolvedValueOnce({ IsFavorite: true })

		renderIsFavorite({ Id: 'track' }, true)
		await new Promise((resolve) => setTimeout(resolve, 10))

		expect(fetchUserData).toHaveBeenCalledTimes(1)
	})
})
