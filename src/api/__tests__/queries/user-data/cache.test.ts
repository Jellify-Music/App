import { beforeEach, afterAll, describe, expect, mock, test } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { JellifyUser } from '../../../../types/JellifyUser'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const user = { id: 'user' } as JellifyUser
const { default: useJellifyStore } = await import('../../../../stores/auth')
const { queryClient } = await import('../../../client')
const { getIsFavoriteFromCache } = await import('../../../queries/user-data/cache')
const { default: UserDataQueryKey } = await import('../../../queries/user-data/keys')

beforeEach(() => {
	queryClient.clear()
	useJellifyStore.setState({ user })
})

afterAll(() => queryClient.clear())

const item = (isFavorite?: boolean): BaseItemDto => ({
	Id: 'track',
	UserData: isFavorite === undefined ? undefined : { Key: 'k', IsFavorite: isFavorite },
})

describe('getIsFavoriteFromCache', () => {
	test('falls back to the item user data when nothing is cached', () => {
		expect(getIsFavoriteFromCache(item(true))).toBe(true)
		expect(getIsFavoriteFromCache(item(false))).toBe(false)
	})

	test('prefers a cached entry: a favorite added in the app after the snapshot', () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'track'), { Key: 'k', IsFavorite: true })

		expect(getIsFavoriteFromCache(item(false))).toBe(true)
	})

	test('prefers a cached entry: a favorite removed in the app after the snapshot', () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'track'), { Key: 'k', IsFavorite: false })

		expect(getIsFavoriteFromCache(item(true))).toBe(false)
	})

	test('a cached entry without IsFavorite counts as not favorited, not as a fallback', () => {
		queryClient.setQueryData(UserDataQueryKey(user, 'track'), { Key: 'k' })

		expect(getIsFavoriteFromCache(item(true))).toBe(false)
	})

	test('is false when there is no cache entry and no user data', () => {
		expect(getIsFavoriteFromCache(item())).toBe(false)
	})

	test('is false without an item, an item id or a signed in user', () => {
		expect(getIsFavoriteFromCache(undefined)).toBe(false)
		expect(getIsFavoriteFromCache({ UserData: { Key: 'k', IsFavorite: true } })).toBe(false)
		useJellifyStore.setState({ user: undefined })
		expect(getIsFavoriteFromCache(item(true))).toBe(false)
	})

	test('does not create cache entries as a side effect', () => {
		getIsFavoriteFromCache(item(true))

		expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
	})
})
