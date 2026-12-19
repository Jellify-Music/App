import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { beforeEach, describe, expect, it, mock } from 'bun:test'

mock.module('app-deviceinfo', () => ({
	getUniqueIdSync: () => 'device-id-1',
	getDeviceNameSync: () => 'Test Phone',
}))

const getItems = mock()
const libraryApi = { getLibraryApi: () => ({ getItems }) }
mock.module('@jellyfin/sdk/lib/utils/api/library-api', () => libraryApi)
mock.module('@jellyfin/sdk/lib/utils/api', () => libraryApi)

const { queryClient } = await import('../../../../client')
const { default: useJellifyStore } = await import('../../../../../stores/auth')
const { fetchFrequentlyPlayed, fetchFrequentlyPlayedArtists } =
	await import('../../../../queries/frequents/utils/frequents')
const { FrequentlyPlayedTracksQuery } = await import('../../../../queries/frequents/queries')
const { FrequentlyPlayedArtistsQueryKey, FrequentlyPlayedTracksQueryKey } =
	await import('../../../../queries/frequents/keys')
const { ArtistQueryKey } = await import('../../../../queries/artist/keys')

const api = {} as never
const user = { id: 'u1', name: 'jerry', accessToken: 'tok' }

const track = (id: string, artist: string | undefined, playCount?: number) =>
	({
		Id: id,
		AlbumArtists: artist ? [{ Id: artist, Name: artist }] : undefined,
		UserData: playCount === undefined ? undefined : { PlayCount: playCount },
	}) as BaseItemDto

beforeEach(() => {
	getItems.mockReset()
	queryClient.clear()
	useJellifyStore.setState({ user }, false)
})

describe('fetchFrequentlyPlayed', () => {
	it('rejects without a client', async () => {
		expect(fetchFrequentlyPlayed(undefined, undefined, 0)).rejects.toBe(
			'Client instance not set',
		)
	})

	it('requests a page of 200 with the upstream parameters', async () => {
		getItems.mockResolvedValue({ data: { Items: [track('t1', 'ar1', 4)] } })
		const controller = new AbortController()

		const result = await fetchFrequentlyPlayed(
			api,
			{ musicLibraryId: 'lib1' },
			3,
			controller.signal,
		)

		expect(result).toHaveLength(1)
		expect(getItems).toHaveBeenCalledWith(
			{
				includeItemTypes: ['Audio'],
				parentId: 'lib1',
				recursive: true,
				limit: 200,
				startIndex: 600,
				sortBy: ['PlayCount'],
				sortOrder: ['Descending'],
				fields: ['ParentId', 'Tags'],
				enableUserData: true,
			},
			{ signal: controller.signal },
		)
	})

	it('resolves an empty page when the response has no items', async () => {
		getItems.mockResolvedValue({ data: {} })
		expect(await fetchFrequentlyPlayed(api, undefined, 0)).toEqual([])
	})
})

describe('fetchFrequentlyPlayedArtists', () => {
	const seed = (pages: unknown[][]) =>
		queryClient.setQueryData(FrequentlyPlayedTracksQueryKey(user, undefined), {
			pages,
			pageParams: pages.map((_, index) => index),
		})

	it('sums play counts per album artist and orders by the sum descending', async () => {
		seed([
			[
				track('t1', 'ar1', 2),
				track('t2', 'ar2', 5),
				track('t3', 'ar1', 4),
				track('t4', 'ar3'),
				track('t5', undefined, 99),
			],
		])
		getItems.mockResolvedValue({
			data: { Items: [{ Id: 'ar3' }, { Id: 'ar2' }, { Id: 'ar1' }] },
		})

		const result = await fetchFrequentlyPlayedArtists(api, user, undefined, 0)

		expect(result.map(({ Id }) => Id)).toEqual(['ar1', 'ar2', 'ar3'])
		expect(getItems).toHaveBeenCalledWith({
			ids: ['ar1', 'ar2', 'ar3'],
			includeItemTypes: ['MusicArtist'],
			fields: ['Genres', 'SortName', 'Tags'],
			enableImages: true,
			enableImageTypes: ['Backdrop', 'Primary'],
			imageTypeLimit: 1,
			enableUserData: true,
		})
		expect(queryClient.getQueryData(ArtistQueryKey('ar2'))).toEqual({ Id: 'ar2' })
	})

	it('drops ids the server did not return', async () => {
		seed([[track('t1', 'ar1', 2), track('t2', 'ar2', 1)]])
		getItems.mockResolvedValue({ data: { Items: [{ Id: 'ar2' }] } })

		const result = await fetchFrequentlyPlayedArtists(api, user, undefined, 0)

		expect(result.map(({ Id }) => Id)).toEqual(['ar2'])
	})

	it('resolves empty without a request when no track has an album artist', async () => {
		seed([[track('t1', undefined, 3)]])
		expect(await fetchFrequentlyPlayedArtists(api, user, undefined, 0)).toEqual([])
		expect(getItems).not.toHaveBeenCalled()
	})

	it('rejects when the requested track page is not cached', async () => {
		seed([[track('t1', 'ar1', 1)]])
		expect(fetchFrequentlyPlayedArtists(api, user, undefined, 1)).rejects.toBeInstanceOf(
			TypeError,
		)
	})
})

describe('frequently played query options', () => {
	it('uses the upstream key, paging and cache config', () => {
		const options = FrequentlyPlayedTracksQuery(user, { musicLibraryId: 'lib1' }, api)
		const full = Array.from({ length: 200 }, (_, index) => track(`t${index}`, 'ar1'))

		expect(options.queryKey).toEqual(['FREQUENTLY_PLAYED_TRACKS_200', 'u1', 'lib1'])
		expect(FrequentlyPlayedArtistsQueryKey(user, undefined)).toEqual([
			'FREQUENTLY_PLAYED_ARTISTS_200',
			'u1',
			'ALL_MUSIC_LIBRARIES',
		])
		expect(options.staleTime).toBe(86400000)
		expect(options.refetchOnMount).toBe(false)
		expect(options.maxPages).toBeUndefined()
		expect(options.getNextPageParam?.(full, [full], 1, [1])).toBe(2)
		expect(options.getNextPageParam?.(full.slice(1), [full], 1, [1])).toBeUndefined()
		expect(options.getPreviousPageParam?.(full, [full], 1, [1])).toBe(0)
		expect(options.getPreviousPageParam?.(full, [full], 0, [0])).toBeUndefined()
	})
})
