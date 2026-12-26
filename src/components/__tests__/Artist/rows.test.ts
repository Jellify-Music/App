import { describe, expect, it } from 'bun:test'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { DEFAULT_ARTIST_PAGE_SETTINGS } from '../../../configs/artist-page'
import { buildArtistRows, type ArtistRowsInput } from '../../Artist/rows'
import { findNewRelease, sectionStart, sortDiscography, trackHeader } from '../../Artist/utils'

const minutes = (n: number) => n * 60 * 10_000_000

const album = (Id: string, length: number, PremiereDate?: string): BaseItemDto => ({
	Id,
	RunTimeTicks: minutes(length),
	...(PremiereDate ? { PremiereDate } : {}),
})

const now = new Date('2026-12-23T00:00:00Z')

const input = (overrides: Partial<ArtistRowsInput>): ArtistRowsInput => ({
	tab: 'home',
	settings: DEFAULT_ARTIST_PAGE_SETTINGS,
	expanded: new Set(),
	favorites: [],
	popular: [],
	tracks: [],
	albums: [],
	featuredOn: [],
	playlists: [],
	similar: [],
	now,
	...overrides,
})

const settings = (overrides: Partial<typeof DEFAULT_ARTIST_PAGE_SETTINGS>) => ({
	...DEFAULT_ARTIST_PAGE_SETTINGS,
	...overrides,
})

const tracks = (count: number) => Array.from({ length: count }, (_, i) => ({ Id: `t${i}` }))

describe('artist page rows', () => {
	it('shows four favourites on Home until Show more is pressed, then offers Show less', () => {
		const favorites = tracks(6)

		const cut = buildArtistRows(input({ favorites }))
		expect(cut.filter((row) => row.type === 'track')).toHaveLength(4)
		expect(cut.some((row) => row.type === 'more')).toBe(true)

		const all = buildArtistRows(input({ favorites, expanded: new Set(['favoriteTracks']) }))
		expect(all.filter((row) => row.type === 'track')).toHaveLength(6)
		expect(all.find((row) => row.type === 'more')).toMatchObject({ expanded: true })
	})

	it('ranks the three most popular tracks on Home, keyed apart from the favourites', () => {
		const rows = buildArtistRows(input({ favorites: tracks(5), popular: tracks(5) }))
		const ranked = rows.filter((row) => row.type === 'track' && row.rank)
		expect(ranked.map((row) => row.type === 'track' && row.rank)).toEqual([1, 2, 3])
		expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length)
	})

	it('holds a place for the popular tracks while they load', () => {
		const keys = buildArtistRows(input({ popularLoading: true })).map((row) => row.key)
		expect(keys.slice(0, 2)).toEqual(['header-popular', 'popular-loading'])
	})

	it('queues every favourite from a row on Home', () => {
		const rows = buildArtistRows(input({ favorites: tracks(6) }))
		const first = rows.find((row) => row.type === 'track')
		expect(first?.type === 'track' && first.tracklist).toHaveLength(6)
	})

	it('has no button when everything already fits', () => {
		const rows = buildArtistRows(input({ favorites: tracks(4) }))
		expect(rows.some((row) => row.type === 'more')).toBe(false)
	})

	it('leaves out empty sections', () => {
		expect(buildArtistRows(input({}))).toEqual([])
		expect(buildArtistRows(input({ tab: 'playlists' }))).toEqual([])
	})

	it('lays the discography out three to a row', () => {
		const albums = ['a', 'b', 'c', 'd'].map((id) => album(id, 40))
		const rows = buildArtistRows(input({ albums }))
		expect(rows.flatMap((row) => (row.type === 'albums' ? [row.albums.length] : []))).toEqual([
			3, 1,
		])
	})

	it('groups the Discography tab by release type', () => {
		const rows = buildArtistRows(
			input({
				tab: 'discography',
				albums: [album('single', 4), album('album', 40), album('ep', 20)],
			}),
		)
		expect(rows.flatMap((row) => (row.type === 'header' ? [row.section] : []))).toEqual([
			'albums',
			'eps',
			'singles',
		])
	})
})

describe('artist page settings', () => {
	const everything = {
		favorites: tracks(6),
		popular: tracks(6),
		albums: [album('ep', 20, '2026-12-01'), album('lp', 40, '2025-01-01')],
		featuredOn: [album('guest', 40)],
		playlists: [{ Id: 'p' }],
		similar: [{ Id: 's' }],
	}
	const headers = (rows: ReturnType<typeof buildArtistRows>) =>
		rows.flatMap((row) => (row.type === 'header' ? [row.section] : []))

	it('leaves out the sections turned off', () => {
		const rows = buildArtistRows(
			input({
				...everything,
				popularLoading: true,
				settings: settings({
					hiddenSections: [
						'favoriteTracks',
						'newRelease',
						'popular',
						'appearsOn',
						'playlists',
						'similar',
					],
				}),
			}),
		)
		expect(headers(rows)).toEqual(['discography'])
		expect(rows.some((row) => row.type === 'release' || row.type === 'loading')).toBe(false)
	})

	it('cuts each section where it is set to', () => {
		const rows = buildArtistRows(
			input({ ...everything, settings: settings({ favoritesLimit: 5, popularLimit: 10 }) }),
		)
		expect(rows.filter((row) => row.type === 'track')).toHaveLength(11)
	})

	it('only calls a release new within the cutoff', () => {
		const release = (newReleaseDays: number) =>
			buildArtistRows(input({ ...everything, settings: settings({ newReleaseDays }) })).find(
				(row) => row.type === 'release',
			)
		expect(release(30)).toBeDefined()
		expect(release(10)).toBeUndefined()
	})

	it('lists releases one to a row, on both tabs', () => {
		for (const tab of ['home', 'discography'] as const) {
			const rows = buildArtistRows(
				input({ ...everything, tab, settings: settings({ releaseLayout: 'list' }) }),
			)
			expect(rows.filter((row) => row.type === 'album')).toHaveLength(3)
			expect(rows.some((row) => row.type === 'albums')).toBe(false)
		}
	})

	it('puts each Home release section in an uncut carousel, but not the Discography tab', () => {
		const carousel = settings({ releaseLayout: 'carousel', releasesLimit: 3 })
		const albums = ['a', 'b', 'c', 'd'].map((id) => album(id, 40))
		const home = buildArtistRows(input({ albums, settings: carousel }))
		const row = home.find((row) => row.type === 'carousel')
		expect(row?.type === 'carousel' && row.albums).toHaveLength(4)
		expect(home.some((row) => row.type === 'more')).toBe(false)

		const discography = buildArtistRows(
			input({ albums, tab: 'discography', settings: carousel }),
		)
		expect(discography.filter((row) => row.type === 'albums')).toHaveLength(2)
	})

	it('can order the Home discography by date alone', () => {
		const rows = buildArtistRows(
			input({
				albums: everything.albums,
				settings: settings({ discographyOrder: 'newest' }),
			}),
		)
		const grid = rows.find((row) => row.type === 'albums')
		expect(grid?.type === 'albums' && grid.albums.map(({ Id }) => Id)).toEqual(['ep', 'lp'])
	})
})

describe('artist releases', () => {
	it('puts albums before shorter releases', () => {
		const sorted = sortDiscography([album('ep', 20), album('lp', 40)])
		expect(sorted.map(({ Id }) => Id)).toEqual(['lp', 'ep'])
	})

	it('picks the latest release from the last year', () => {
		const albums = [album('old', 40, '2021-08-27'), album('new', 10, '2026-06-01')]
		expect(findNewRelease(albums, 365, now)?.Id).toBe('new')
	})

	it('has no new release when the latest is over a year old or undated', () => {
		expect(findNewRelease([album('old', 40, '2021-08-27')], 365, now)).toBeUndefined()
		expect(findNewRelease([album('undated', 40)], 365, now)).toBeUndefined()
	})
})

describe('artist track letters', () => {
	it('finds the row where a letter section starts', () => {
		const sections = [{ data: tracks(2) }, { data: tracks(3) }, { data: tracks(1) }]
		expect([0, 1, 2].map((index) => sectionStart(sections, index))).toEqual([0, 2, 5])
	})
})

describe('artist header position', () => {
	const top = { y: 0, bottom: 400 }

	it('follows a header that moves', () => {
		expect(trackHeader(top, { y: -100, height: 400 }, false)).toEqual({ y: -100, bottom: 300 })
		expect(trackHeader(top, { y: -100, height: 400 }, true)).toEqual({ y: -100, bottom: 300 })
	})

	it('knows a header left unmoved by a jump has been recycled', () => {
		expect(trackHeader(top, { y: 0, height: 400 }, true).bottom).toBe(0)
	})

	it('keeps what it knew when nothing moved', () => {
		const gone = { y: 0, bottom: 0 }
		expect(trackHeader(gone, { y: 0, height: 400 }, false)).toBe(gone)
	})
})
