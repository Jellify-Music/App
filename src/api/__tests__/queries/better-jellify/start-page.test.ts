import { describe, expect, it } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import QueryPersistenceConfig from '../../../../configs/querying/persistence.config'
import { QueryKeys } from '../../../../enums/query-keys'
import {
	sameListOtherStart,
	startPageKey,
	startPageOptions,
} from '../../../queries/better-jellify/start-page'

const albumsKey = (startPage: number) => [
	QueryKeys.InfiniteAlbums,
	undefined,
	'library',
	'Name',
	false,
	...startPageKey(startPage),
]

describe('startPageKey', () => {
	it('leaves the key of the list from the top as it was without the plugin', () => {
		expect(startPageKey(0)).toEqual([])
		expect(startPageKey(3)).toEqual(['start:3'])
	})
})

describe('sameListOtherStart', () => {
	it('matches the same list at another page, not another list', () => {
		expect(sameListOtherStart(albumsKey(0), albumsKey(3))).toBe(true)
		expect(sameListOtherStart(albumsKey(3), albumsKey(5))).toBe(true)
		const favourites = [QueryKeys.InfiniteAlbums, true, 'library', 'Name', false]
		expect(sameListOtherStart(favourites, albumsKey(3))).toBe(false)
	})
})

describe('startPageOptions', () => {
	it('keeps showing the list while a jump loads, but not while another list loads', () => {
		const { placeholderData } = startPageOptions(3, albumsKey(3))
		const pages = { pages: [['album']], pageParams: [0] }
		expect(placeholderData(pages, { queryKey: albumsKey(0) })).toBe(pages)
		expect(placeholderData(pages, { queryKey: [QueryKeys.InfiniteArtists] })).toBeUndefined()
		expect(placeholderData(pages, undefined)).toBeUndefined()
	})

	it('saves the list from the top to disk as before, and never a list a jump started', async () => {
		const client = new QueryClient()
		for (const startPage of [0, 3]) {
			const { initialPageParam, placeholderData, ...options } = startPageOptions(
				startPage,
				albumsKey(startPage),
			)
			expect(initialPageParam).toBe(startPage)
			expect(placeholderData).toBeFunction()
			await client.query({
				queryKey: albumsKey(startPage),
				queryFn: () => [`page ${startPage}`],
				...options,
			})
		}
		const shouldDehydrate = QueryPersistenceConfig.dehydrateOptions!.shouldDehydrateQuery!
		const cache = client.getQueryCache()
		const top = cache.find({ queryKey: albumsKey(0), exact: true })!
		const jumped = cache.find({ queryKey: albumsKey(3), exact: true })!
		expect(shouldDehydrate(top)).toBe(true)
		expect(top.gcTime).not.toBe(15 * 60 * 1000)
		expect(shouldDehydrate(jumped)).toBe(false)
		expect(jumped.gcTime).toBe(15 * 60 * 1000)
	})
})
