import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const getItems = mock()
const libraryApi = { getLibraryApi: () => ({ getItems }) }
mock.module('@jellyfin/sdk/lib/utils/api/library-api', () => libraryApi)
const sdkApi = await import('@jellyfin/sdk/lib/utils/api')
mock.module('@jellyfin/sdk/lib/utils/api', () => ({ ...sdkApi, ...libraryApi }))

const { queryClient } = await import('../../../../client')
const { default: useJellifyStore } = await import('../../../../../stores/auth')
const { fetchRecentlyPlayed, fetchRecentlyPlayedArtists } =
	await import('../../../../queries/recents/utils')
const { PlayItAgainQuery, useRecentlyPlayedTracks } = await import('../../../../queries/recents')
const { RecentlyPlayedTracksQueryKey, RecentlyPlayedArtistsQueryKey } =
	await import('../../../../queries/recents/keys')
const { default: UserDataQueryKey } = await import('../../../../queries/user-data/keys')
const { ArtistQueryKey } = await import('../../../../queries/artist/keys')

const api = {} as never
const user = { id: 'u1', name: 'jerry', accessToken: 'tok' }

const track = (id: string, parent: string, artist?: string) =>
	({
		Id: id,
		Name: `track ${id}`,
		Album: `album ${parent}`,
		ParentId: parent,
		RunTimeTicks: 10,
		UserData: { PlayCount: 1 },
		ArtistItems: artist ? [{ Id: artist, Name: artist }] : undefined,
	}) as BaseItemDto

beforeEach(() => {
	getItems.mockReset()
	queryClient.clear()
	useJellifyStore.setState({ user }, false)
})

describe('fetchRecentlyPlayed', () => {
	it('rejects when the client or user is missing', async () => {
		expect(fetchRecentlyPlayed(undefined, user, undefined, 0)).rejects.toBe(
			'Client instance not set',
		)
		expect(fetchRecentlyPlayed(api, undefined, undefined, 0)).rejects.toBe(
			'User instance not set',
		)
	})

	it('requests a page of 50 with the upstream parameters', async () => {
		getItems.mockResolvedValue({ data: { Items: [] } })
		const controller = new AbortController()
		await fetchRecentlyPlayed(api, user, { musicLibraryId: 'lib1' }, 2, controller.signal)

		expect(getItems).toHaveBeenCalledWith(
			{
				includeItemTypes: ['Audio'],
				startIndex: 100,
				userId: 'u1',
				limit: 50,
				parentId: 'lib1',
				recursive: true,
				sortBy: ['DatePlayed'],
				sortOrder: ['Descending'],
				fields: ['ParentId', 'Tags'],
				enableUserData: true,
			},
			{ signal: controller.signal },
		)
	})

	it('resolves an empty page when the response has no items', async () => {
		getItems.mockResolvedValue({ data: {} })
		expect(await fetchRecentlyPlayed(api, user, undefined, 0)).toEqual([])
	})

	it('folds albums with three or more tracks into one item at the first occurrence', async () => {
		const items = [
			track('t1', 'a1'),
			track('t2', 'b1'),
			track('t3', 'a1'),
			track('t4', 'a1'),
			track('t5', 'b1'),
			track('t6', 'c1'),
		]
		getItems.mockResolvedValue({ data: { Items: items } })

		const result = await fetchRecentlyPlayed(api, user, undefined, 0)

		expect(result.map(({ Id }) => Id)).toEqual(['a1', 't2', 't5', 't6'])
		expect(result[0]).toEqual({
			...items[0],
			Type: 'MusicAlbum',
			Name: 'album a1',
			Id: 'a1',
			RunTimeTicks: undefined,
		})
	})

	it('keeps tracks of an album with two tracks and tracks without a parent', async () => {
		const noParent = { Id: 'x', Name: 'x' } as BaseItemDto
		getItems.mockResolvedValue({
			data: { Items: [track('t1', 'a1'), noParent, track('t2', 'a1'), noParent] },
		})

		const result = await fetchRecentlyPlayed(api, user, undefined, 0)

		expect(result.map(({ Id }) => Id)).toEqual(['t1', 'x', 't2', 'x'])
	})

	it('caches user data only for visited tracks', async () => {
		getItems.mockResolvedValue({
			data: { Items: [track('t1', 'a1'), track('t2', 'a1'), track('t3', 'a1')] },
		})

		await fetchRecentlyPlayed(api, user, undefined, 0)

		expect(queryClient.getQueryData(UserDataQueryKey(user, 't1'))).toEqual({ PlayCount: 1 })
		expect(queryClient.getQueryData(UserDataQueryKey(user, 't2'))).toBeUndefined()
		expect(queryClient.getQueryData(UserDataQueryKey(user, 't3'))).toBeUndefined()
	})

	it('rejects with the request error', async () => {
		const error = new Error('boom')
		getItems.mockRejectedValue(error)
		spyOn(console, 'error').mockImplementation(() => {})
		expect(fetchRecentlyPlayed(api, user, undefined, 0)).rejects.toBe(error)
	})
})

describe('fetchRecentlyPlayedArtists', () => {
	const seed = (pages: unknown[][]) =>
		queryClient.setQueryData(RecentlyPlayedTracksQueryKey(user, undefined), {
			pages,
			pageParams: pages.map((_, index) => index),
		})

	it('returns details in first-appearance order without duplicates', async () => {
		seed([[track('t1', 'a1', 'ar2'), track('t2', 'a2', 'ar1'), track('t3', 'a3', 'ar2')]])
		getItems.mockResolvedValue({
			data: { Items: [{ Id: 'ar1', UserData: { PlayCount: 3 } }, { Id: 'ar2' }] },
		})

		const result = await fetchRecentlyPlayedArtists(api, user, undefined, 0)

		expect(result.map(({ Id }) => Id)).toEqual(['ar2', 'ar1'])
		expect(getItems.mock.calls[0][0]).toEqual({
			userId: 'u1',
			includeItemTypes: ['MusicArtist'],
			ids: ['ar2', 'ar1'],
			fields: ['Genres', 'SortName', 'Tags'],
			enableImages: true,
			enableImageTypes: ['Backdrop', 'Primary'],
			imageTypeLimit: 1,
			enableUserData: true,
		})
		expect(queryClient.getQueryData(ArtistQueryKey('ar1'))).toEqual({
			Id: 'ar1',
			UserData: { PlayCount: 3 },
		})
		expect(queryClient.getQueryData(UserDataQueryKey(user, 'ar1'))).toEqual({ PlayCount: 3 })
	})

	it('resolves empty without a request when no track has an artist', async () => {
		seed([[track('t1', 'a1')]])
		expect(await fetchRecentlyPlayedArtists(api, user, undefined, 0)).toEqual([])
		expect(getItems).not.toHaveBeenCalled()
	})

	it('rejects when the requested track page is not cached', async () => {
		seed([[track('t1', 'a1', 'ar1')]])
		expect(fetchRecentlyPlayedArtists(api, user, undefined, 1)).rejects.toBeInstanceOf(
			TypeError,
		)
	})
})

describe('recently played query options', () => {
	it('uses the upstream key, paging and cache config', () => {
		const options = PlayItAgainQuery({ musicLibraryId: 'lib1' })
		const full = Array.from({ length: 50 }, (_, index) => track(`t${index}`, 'a'))

		expect(options.queryKey).toEqual(['RECENTLY_PLAYED_TRACKS', 'u1', 'lib1'])
		expect(PlayItAgainQuery(undefined).queryKey).toEqual([
			'RECENTLY_PLAYED_TRACKS',
			'u1',
			'ALL_MUSIC_LIBRARIES',
		])
		expect(RecentlyPlayedArtistsQueryKey(user, undefined)).toEqual([
			'RECENTLY_PLAYED_ARTISTS',
			'u1',
			'ALL_MUSIC_LIBRARIES',
		])
		expect(options.initialPageParam).toBe(0)
		expect(options.staleTime).toBe(3600000)
		expect(options.maxPages).toBe(2)
		expect(options.getNextPageParam?.(full, [full], 3, [3])).toBe(4)
		expect(options.getNextPageParam?.(full.slice(1), [full], 3, [3])).toBeUndefined()
		expect(options.getPreviousPageParam?.(full, [full], 2, [2])).toBe(1)
		expect(options.getPreviousPageParam?.(full, [full], 0, [0])).toBeUndefined()
		expect(typeof useRecentlyPlayedTracks).toBe('function')
	})
})
