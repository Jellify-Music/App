import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { filterForAlbums, filterForEPs } from '../../configs/categorizing/albums.config'

const NEW_RELEASE_DAYS = 365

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

/** The latest release, if it came out within the last year. */
export function findNewRelease(albums: BaseItemDto[], now: Date = new Date()) {
	const released = (album: BaseItemDto) => Date.parse(album.PremiereDate ?? '') || 0
	const latest = albums.reduce<BaseItemDto | undefined>(
		(best, album) => (!best || released(album) > released(best) ? album : best),
		undefined,
	)
	if (!latest) return undefined
	const age = now.getTime() - released(latest)
	return released(latest) && age <= NEW_RELEASE_DAYS * 24 * 60 * 60 * 1000 ? latest : undefined
}

export function chunk<T>(items: T[], size: number): T[][] {
	const rows: T[][] = []
	for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size))
	return rows
}
