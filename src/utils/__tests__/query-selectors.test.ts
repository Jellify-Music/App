import { describe, expect, it } from 'bun:test'
import { BaseItemKind, ItemSortBy } from '@jellyfin/sdk/lib/generated-client'
import flattenInfiniteQueryPages from '../query-selectors'

const pages = (items: object[][]) => ({ pages: items, pageParams: items.map((_, i) => i) }) as never

describe('flattenInfiniteQueryPages', () => {
	it('groups by sort name letter and falls back to #', () => {
		const result = flattenInfiniteQueryPages(
			pages([
				[
					{ Id: '1', SortName: 'apple' },
					{ Id: '2', SortName: '1984' },
				],
				[{ Id: '3', SortName: 'avocado' }, { Id: '4' }],
			]),
		)
		expect(result.map((s) => s.title)).toEqual(['A', '#'])
		expect(result[0].data.map((i) => i.Id)).toEqual(['1', '3'])
		expect(result[1].data.map((i) => i.Id)).toEqual(['2', '4'])
	})

	it('uses the trimmed name for audio items', () => {
		const result = flattenInfiniteQueryPages(
			pages([[{ Id: '1', Type: BaseItemKind.Audio, Name: '  zed', SortName: 'a' }]]),
		)
		expect(result[0].title).toBe('Z')
	})

	it('groups by artist or album when sorting by them', () => {
		const items = [
			[
				{ Id: '1', AlbumArtist: 'Beck', Album: 'Odelay' },
				{ Id: '2', Artists: ['Air'], Album: ' Moon' },
				{ Id: '3' },
			],
		]
		expect(
			flattenInfiniteQueryPages(pages(items), { sortBy: ItemSortBy.Artist }).map(
				(s) => s.title,
			),
		).toEqual(['B', 'A', '#'])
		expect(
			flattenInfiniteQueryPages(pages(items), { sortBy: ItemSortBy.Album }).map(
				(s) => s.title,
			),
		).toEqual(['O', 'M', '#'])
	})
})
