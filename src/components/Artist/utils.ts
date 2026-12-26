import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { filterForAlbums, filterForEPs } from '../../configs/categorizing/albums.config'

export type ReleaseType = 'album' | 'ep' | 'single' | 'other'

export function releaseType(album: BaseItemDto): ReleaseType {
	if (typeof album.RunTimeTicks !== 'number') return 'other'
	if (filterForAlbums(album)) return 'album'
	return filterForEPs(album) ? 'ep' : 'single'
}

/** Albums first, then everything else, keeping the newest-first order within each. */
export function sortDiscography(albums: BaseItemDto[]) {
	return [
		...albums.filter((album) => releaseType(album) === 'album'),
		...albums.filter((album) => releaseType(album) !== 'album'),
	]
}

/** The latest release, if it came out within the last `days`. */
export function findNewRelease(albums: BaseItemDto[], days: number, now: Date = new Date()) {
	const released = (album: BaseItemDto) => Date.parse(album.PremiereDate ?? '') || 0
	const latest = albums.reduce<BaseItemDto | undefined>(
		(best, album) => (!best || released(album) > released(best) ? album : best),
		undefined,
	)
	if (!latest) return undefined
	const age = now.getTime() - released(latest)
	return released(latest) && age <= days * 24 * 60 * 60 * 1000 ? latest : undefined
}

export function chunk<T>(items: T[], size: number): T[][] {
	const rows: T[][] = []
	for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size))
	return rows
}

/** The index of a section's first item once the sections are joined into one list. */
export function sectionStart(sections: { data: unknown[] }[], sectionIndex: number) {
	return sections.slice(0, sectionIndex).reduce((total, { data }) => total + data.length, 0)
}

export type HeaderPosition = { y: number; bottom: number }

/**
 * Where the bottom of a list's header is, from its measured position after a scroll.
 *
 * The list's own scroll offset can't be used: it's estimated from the size of the visible rows,
 * which is far out for a tall header. A recycled header keeps the position it left with, so an
 * unmoved one after a jump down the list has gone.
 */
export function trackHeader(
	last: HeaderPosition,
	{ y, height }: { y: number; height: number },
	jumped: boolean,
): HeaderPosition {
	if (y !== last.y) return { y, bottom: y + height }
	return jumped ? { y, bottom: 0 } : last
}

/** How far to scroll a tab bar so that a tab is wholly in view, moving no further than needed. */
export function tabOffset(
	index: number,
	offset: number,
	width: number,
	count: number,
	tabWidth: number,
) {
	const furthest = Math.max(count * tabWidth - width, 0)
	const least = Math.max((index + 1) * tabWidth - width, 0)
	const most = Math.min(index * tabWidth, furthest)
	return Math.min(Math.max(offset, least), most)
}
