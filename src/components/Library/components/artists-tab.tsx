import { useAlbumArtists } from '../../../api/queries/artist'
import Artists from '../../Artists/component'
import useLibraryStore from '../../../stores/library'
import { libraryListId, useLetterJump } from '../../../api/queries/better-jellify/letter-index'
import { useJellifyLibrary } from '../../../stores/auth'

function ArtistsTab(): React.JSX.Element {
	const sortDescending = useLibraryStore((state) => {
		const sd = state.sortDescending as Record<string, boolean> | boolean
		if (typeof sd === 'boolean') return sd
		return sd?.artists ?? false
	})
	const filters = useLibraryStore((state) => state.filters.artists)

	// Album artists are always sorted by SortName, which the server's letter index matches in
	// ascending order. Favourites is the list's only filter.
	const [library] = useJellifyLibrary()
	const listId = libraryListId(
		'artists',
		library?.musicLibraryId,
		'SortName',
		sortDescending,
		filters,
	)

	const artistsInfiniteQuery = useAlbumArtists(listId)

	const jumpToLetter = useLetterJump(
		'artists',
		listId,
		!sortDescending,
		'SortName',
		filters.isFavorites === true,
		artistsInfiniteQuery.isError,
	)

	return (
		<Artists
			artistsInfiniteQuery={artistsInfiniteQuery}
			sortDescending={sortDescending}
			jumpToLetter={jumpToLetter}
		/>
	)
}

export default ArtistsTab
