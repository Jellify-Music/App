import { startPageKey } from '../better-jellify/start-page'
import type { JellifyLibrary } from '../../../types/JellifyLibrary'
import { MusicLibraryQueryKey } from '../libraries/keys'

export enum TrackQueryKeys {
	AllTracks = 'ALL_TRACKS',
	PlaylistTracks = 'PLAYLIST_TRACKS',
}

export const TracksQueryKey = (
	isFavorites: boolean,
	isDownloaded: boolean,
	isUnplayed: boolean,
	sortDescending: boolean,
	library: JellifyLibrary | undefined,
	downloads: number | undefined,
	artistId?: string,
	sortBy?: string,
	sortOrder?: string,
	genreIds?: string[],
	yearMin?: number,
	yearMax?: number,
	startPage?: number,
) => [
	TrackQueryKeys.AllTracks,
	MusicLibraryQueryKey(library?.musicLibraryId),
	`favorites:${isFavorites}`,
	`unplayed:${isUnplayed}`,
	isDownloaded ? `${isDownloaded} - ${downloads}` : isDownloaded,
	sortDescending,
	artistId,
	sortBy,
	sortOrder,
	genreIds && genreIds.length > 0 ? `genres:${genreIds.sort().join(',')}` : undefined,
	yearMin,
	yearMax,
	...startPageKey(startPage ?? 0),
]
