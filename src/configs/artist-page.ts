import type { ArtistTab } from '../components/Artist/tabs'

/** The Home sections that can be turned off. */
export type HideableSection =
	'favoriteTracks' | 'newRelease' | 'popular' | 'appearsOn' | 'playlists' | 'similar'

export const HIDEABLE_SECTIONS: HideableSection[] = [
	'favoriteTracks',
	'newRelease',
	'popular',
	'appearsOn',
	'playlists',
	'similar',
]

export type ReleaseLayout = 'grid' | 'list' | 'carousel'
export type DiscographyOrder = 'albumsFirst' | 'newest'

export const RELEASE_LAYOUTS: ReleaseLayout[] = ['grid', 'list', 'carousel']
export const DISCOGRAPHY_ORDERS: DiscographyOrder[] = ['albumsFirst', 'newest']
export const NEW_RELEASE_DAYS_OPTIONS = [30, 90, 180, 365]
export const FAVORITES_LIMIT_OPTIONS = [3, 4, 5, 10]
export const POPULAR_LIMIT_OPTIONS = [3, 5, 10]
/** Multiples of the grid's three columns. */
export const RELEASES_LIMIT_OPTIONS = [3, 6, 9, 12]

export interface ArtistPageSettings {
	hiddenSections: HideableSection[]
	showLogo: boolean
	/** How recent the latest release must be to be shown as new. */
	newReleaseDays: number
	releaseLayout: ReleaseLayout
	/** How many of each Home section show before "Show more". */
	favoritesLimit: number
	popularLimit: number
	releasesLimit: number
	defaultTab: ArtistTab
	discographyOrder: DiscographyOrder
}

export const DEFAULT_ARTIST_PAGE_SETTINGS: ArtistPageSettings = {
	hiddenSections: [],
	showLogo: true,
	newReleaseDays: 365,
	releaseLayout: 'grid',
	favoritesLimit: 4,
	popularLimit: 3,
	releasesLimit: 6,
	defaultTab: 'home',
	discographyOrder: 'albumsFirst',
}
