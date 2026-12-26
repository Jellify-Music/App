import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import type { ArtistPageSettings, HideableSection } from '../../configs/artist-page'
import type { ArtistTab } from './tabs'
import { chunk } from '../../utils/arrays'
import { findNewRelease, releaseType, sortDiscography } from './utils'

const GRID_COLUMNS = 3

export type ArtistSection =
	| 'favoriteTracks'
	| 'popular'
	| 'discography'
	| 'albums'
	| 'eps'
	| 'singles'
	| 'other'
	| 'featuredOn'
	| 'appearsOn'
	| 'playlists'
	| 'similar'

export type ArtistRow = { key: string } & (
	| { type: 'header'; section: ArtistSection; tab?: ArtistTab }
	| { type: 'track'; track: BaseItemDto; index: number; tracklist: BaseItemDto[]; rank?: number }
	| { type: 'release'; album: BaseItemDto }
	| { type: 'albums'; albums: BaseItemDto[] }
	| { type: 'album'; album: BaseItemDto }
	| { type: 'carousel'; albums: BaseItemDto[] }
	| { type: 'more'; section: ArtistSection; expanded: boolean }
	| { type: 'playlist'; playlist: BaseItemDto }
	| { type: 'playlists'; playlists: BaseItemDto[] }
	| { type: 'similar'; artists: BaseItemDto[] }
	| { type: 'info' }
	| { type: 'loading' }
)

export interface ArtistRowsInput {
	tab: ArtistTab
	settings: ArtistPageSettings
	/** Home sections showing everything, after "Show more". */
	expanded: ReadonlySet<string>
	favorites: BaseItemDto[]
	popular: BaseItemDto[]
	popularLoading?: boolean
	tracks: BaseItemDto[]
	albums: BaseItemDto[]
	featuredOn: BaseItemDto[]
	playlists: BaseItemDto[]
	similar: BaseItemDto[]
	now?: Date
}

const header = (section: ArtistSection, tab?: ArtistTab): ArtistRow => ({
	key: `header-${section}`,
	type: 'header',
	section,
	...(tab ? { tab } : {}),
})

const trackRows = (tracks: BaseItemDto[], tracklist = tracks): ArtistRow[] =>
	tracks.map((track, index) => ({
		key: `track-${track.Id}`,
		type: 'track',
		track,
		index,
		tracklist,
	}))

const gridRows = (section: ArtistSection, albums: BaseItemDto[]): ArtistRow[] =>
	chunk(albums, GRID_COLUMNS).map((row) => ({
		key: `${section}-${row[0]!.Id}`,
		type: 'albums',
		albums: row,
	}))

const listRows = (section: ArtistSection, albums: BaseItemDto[]): ArtistRow[] =>
	albums.map((album) => ({ key: `${section}-${album.Id}`, type: 'album', album }))

/** A Home section of releases. A carousel scrolls sideways, so it's never cut short. */
function releaseRows(
	section: ArtistSection,
	albums: BaseItemDto[],
	{ releaseLayout, releasesLimit }: ArtistPageSettings,
	expanded: ReadonlySet<string>,
): ArtistRow[] {
	if (releaseLayout === 'carousel')
		return [{ key: `${section}-carousel`, type: 'carousel', albums }]
	const toRows = releaseLayout === 'list' ? listRows : gridRows
	return limited(albums, releasesLimit, section, expanded, (shown) => toRows(section, shown))
}

/** A home section cut to `limit` items, with a button to show the rest or cut it again. */
function limited<T>(
	items: T[],
	limit: number,
	section: ArtistSection,
	expanded: ReadonlySet<string>,
	toRows: (items: T[]) => ArtistRow[],
): ArtistRow[] {
	if (items.length <= limit) return toRows(items)
	const open = expanded.has(section)
	return [
		...toRows(open ? items : items.slice(0, limit)),
		{ key: `more-${section}`, type: 'more', section, expanded: open },
	]
}

function homeRows({
	settings,
	expanded,
	favorites,
	popular,
	popularLoading,
	albums,
	featuredOn,
	playlists,
	similar,
	now,
}: ArtistRowsInput): ArtistRow[] {
	const rows: ArtistRow[] = []
	const shows = (section: HideableSection) => !settings.hiddenSections.includes(section)

	if (shows('favoriteTracks') && favorites.length > 0)
		rows.push(
			header('favoriteTracks'),
			...limited(favorites, settings.favoritesLimit, 'favoriteTracks', expanded, (shown) =>
				trackRows(shown, favorites),
			),
		)

	const release = shows('newRelease')
		? findNewRelease(albums, settings.newReleaseDays, now)
		: undefined
	if (release) rows.push({ key: 'release', type: 'release', album: release })

	// The first answer for an artist can take a few seconds
	if (shows('popular') && popularLoading)
		rows.push(header('popular'), { key: 'popular-loading', type: 'loading' })
	else if (shows('popular') && popular.length > 0)
		rows.push(
			header('popular'),
			...limited(popular, settings.popularLimit, 'popular', expanded, (shown) =>
				trackRows(shown, popular).map(
					(row, index) =>
						({ ...row, key: `popular-${row.key}`, rank: index + 1 }) as ArtistRow,
				),
			),
		)

	if (albums.length > 0)
		rows.push(
			header('discography', 'discography'),
			...releaseRows(
				'discography',
				settings.discographyOrder === 'albumsFirst' ? sortDiscography(albums) : albums,
				settings,
				expanded,
			),
		)

	if (shows('appearsOn') && featuredOn.length > 0)
		rows.push(
			header('appearsOn', 'discography'),
			...releaseRows('appearsOn', featuredOn, settings, expanded),
		)

	if (shows('playlists') && playlists.length > 0)
		rows.push(header('playlists', 'playlists'), {
			key: 'playlists',
			type: 'playlists',
			playlists,
		})

	if (shows('similar') && similar.length > 0)
		rows.push(header('similar'), { key: 'similar', type: 'similar', artists: similar })

	return rows
}

function discographyRows({ settings, albums, featuredOn }: ArtistRowsInput): ArtistRow[] {
	const sections: [ArtistSection, BaseItemDto[]][] = [
		['albums', albums.filter((album) => releaseType(album) === 'album')],
		['eps', albums.filter((album) => releaseType(album) === 'ep')],
		['singles', albums.filter((album) => releaseType(album) === 'single')],
		['other', albums.filter((album) => releaseType(album) === 'other')],
		['featuredOn', featuredOn],
	]
	// This tab shows everything, which is slow to browse sideways, so a carousel is a grid here
	const toRows = settings.releaseLayout === 'list' ? listRows : gridRows
	return sections.flatMap(([section, items]) =>
		items.length > 0 ? [header(section), ...toRows(section, items)] : [],
	)
}

export function buildArtistRows(input: ArtistRowsInput): ArtistRow[] {
	switch (input.tab) {
		case 'home':
			return homeRows(input)
		case 'discography':
			return discographyRows(input)
		case 'tracks':
			return trackRows(input.tracks)
		case 'playlists':
			return input.playlists.map((playlist): ArtistRow => ({
				key: `playlist-${playlist.Id}`,
				type: 'playlist',
				playlist,
			}))
		case 'info':
			return [{ key: 'info', type: 'info' }]
	}
}
