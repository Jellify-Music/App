import { describe, expect, it } from 'bun:test'
import { BaseItemKind, ItemSortBy } from '@jellyfin/sdk/lib/generated-client'
import flattenInfiniteQueryPages from '../query-selectors'

const pages = (items: object[][]) => ({ pages: items, pageParams: items.map((_, i) => i) }) as never

const titles = (items: object[][], sortBy?: ItemSortBy) =>
	flattenInfiniteQueryPages(pages(items), { sortBy }).map((s) => s.title)

describe('flattenInfiniteQueryPages', () => {
	it('returns no sections for no pages or empty pages', () => {
		expect(flattenInfiniteQueryPages(pages([]))).toEqual([])
		expect(flattenInfiniteQueryPages(pages([[], []]))).toEqual([])
	})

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

	it('does not trim SortName for non-audio items', () => {
		expect(titles([[{ SortName: ' apple' }]])).toEqual(['#'])
		expect(titles([[{ Type: BaseItemKind.MusicAlbum, SortName: ' apple' }]])).toEqual(['#'])
	})

	it('ignores Name for non-audio items', () => {
		expect(titles([[{ Type: BaseItemKind.MusicArtist, Name: 'Beck' }]])).toEqual(['#'])
	})

	it('uses the trimmed name for audio items and ignores SortName', () => {
		const result = flattenInfiniteQueryPages(
			pages([[{ Id: '1', Type: BaseItemKind.Audio, Name: '  zed', SortName: 'a' }]]),
		)
		expect(result[0].title).toBe('Z')
	})

	it('puts audio items without a name or with a blank name in #', () => {
		expect(
			titles([
				[
					{ Type: BaseItemKind.Audio, SortName: 'a' },
					{ Type: BaseItemKind.Audio, Name: '   ' },
				],
			]),
		).toEqual(['#'])
	})

	it('upper-cases the letter', () => {
		expect(titles([[{ SortName: 'banana' }, { SortName: 'Berry' }]])).toEqual(['B'])
	})

	it('puts digits, symbols and accented letters in #', () => {
		const result = flattenInfiniteQueryPages(
			pages([
				[
					{ Id: '1', SortName: '9 lives' },
					{ Id: '2', SortName: '!bang' },
					{ Id: '3', SortName: 'Émile' },
					{ Id: '4', SortName: 'émile' },
					{ Id: '5', SortName: 'ñandu' },
					{ Id: '6', SortName: 'Zed' },
				],
			]),
		)
		expect(result.map((s) => s.title)).toEqual(['#', 'Z'])
		expect(result[0].data.map((i) => i.Id)).toEqual(['1', '2', '3', '4', '5'])
	})

	it('keeps sections in first-seen order, not alphabetical', () => {
		expect(
			titles([
				[{ SortName: 'zebra' }, { SortName: '1' }, { SortName: 'apple' }],
				[{ SortName: 'zoo' }],
			]),
		).toEqual(['Z', '#', 'A'])
	})

	it('keeps item order across pages within a section', () => {
		const result = flattenInfiniteQueryPages(
			pages([
				[{ Id: '1', SortName: 'a' }],
				[{ Id: '2', SortName: 'b' }],
				[{ Id: '3', SortName: 'a' }],
			]),
		)
		expect(result.map((s) => s.title)).toEqual(['A', 'B'])
		expect(result[0].data.map((i) => i.Id)).toEqual(['1', '3'])
	})

	describe('sortBy Artist', () => {
		const sortBy = ItemSortBy.Artist

		it('prefers the trimmed AlbumArtist', () => {
			expect(titles([[{ AlbumArtist: '  beck', Artists: ['Air'] }]], sortBy)).toEqual(['B'])
		})

		it('falls back to the trimmed first artist', () => {
			expect(titles([[{ Artists: [' air', 'Beck'] }]], sortBy)).toEqual(['A'])
			expect(titles([[{ AlbumArtist: '   ', Artists: ['Air'] }]], sortBy)).toEqual(['A'])
		})

		it('uses # when no artist is available', () => {
			expect(
				titles(
					[[{ SortName: 'a' }, { Artists: [] }, { AlbumArtist: '', Artists: ['  '] }]],
					sortBy,
				),
			).toEqual(['#'])
		})

		it('puts non A-Z artists in #', () => {
			expect(titles([[{ AlbumArtist: 'Émilie' }, { AlbumArtist: '2Pac' }]], sortBy)).toEqual([
				'#',
			])
		})
	})

	describe('sortBy Album', () => {
		const sortBy = ItemSortBy.Album

		it('uses the trimmed Album', () => {
			expect(titles([[{ Album: ' moon', SortName: 'x' }]], sortBy)).toEqual(['M'])
		})

		it('uses # for a missing or blank album', () => {
			expect(titles([[{ SortName: 'x' }, { Album: '  ' }]], sortBy)).toEqual(['#'])
		})
	})

	it('uses the name rules for other sortBy values', () => {
		for (const sortBy of [ItemSortBy.Name, ItemSortBy.SortName, ItemSortBy.PlayCount]) {
			expect(
				titles(
					[
						[
							{
								Type: BaseItemKind.Audio,
								Name: ' kilo',
								Album: 'Zulu',
								AlbumArtist: 'Yankee',
							},
						],
					],
					sortBy,
				),
			).toEqual(['K'])
		}
	})
})
