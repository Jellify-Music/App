import { MusicLibraryQueryKey } from '../libraries/keys'

export const GenresQueryKey = (libraryId: string | undefined, userId: string | undefined) => [
	'Genres',
	MusicLibraryQueryKey(libraryId),
	userId,
]

export const GenreTracksQueryKey = (
	genreId: string | undefined,
	libraryId: string | undefined,
	userId: string | undefined,
) => ['GenreTracks', genreId, MusicLibraryQueryKey(libraryId), userId]
