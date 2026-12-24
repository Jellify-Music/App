import useAlbums from '../../../api/queries/album'
import Albums from '../../Albums/component'
import useLibraryStore from '../../../stores/library'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { libraryListId, useLetterJump } from '../../../api/queries/better-jellify/letter-index'
import { useJellifyLibrary } from '../../../stores/auth'

function AlbumsTab(): React.JSX.Element {
	const sortBy = useLibraryStore((state) => {
		const sb = state.sortBy as Record<string, string> | string
		if (typeof sb === 'string') return sb
		return sb?.albums ?? ItemSortBy.Album
	})
	const sortDescending = useLibraryStore((state) => {
		const sd = state.sortDescending as Record<string, boolean> | boolean
		if (typeof sd === 'boolean') return sd
		return sd?.albums ?? false
	})
	const filters = useLibraryStore((state) => state.filters.albums)

	// The server's letter index matches the list sorted ascending by Name or SortName, with no
	// filter but favourites.
	const sortsByName = sortBy === ItemSortBy.Name || sortBy === ItemSortBy.SortName
	const canJump =
		sortsByName && !sortDescending && filters.yearMin == null && filters.yearMax == null

	// A jump applies to this list only: another library, order or filter starts from the top.
	const [library] = useJellifyLibrary()
	const listId = libraryListId('albums', library?.musicLibraryId, sortBy, sortDescending, filters)

	const albumsInfiniteQuery = useAlbums(listId)

	const jumpToLetter = useLetterJump(
		'albums',
		listId,
		canJump,
		sortBy === ItemSortBy.SortName ? 'SortName' : 'Name',
		filters.isFavorites === true,
		albumsInfiniteQuery.isError,
	)

	return (
		<Albums
			albumsInfiniteQuery={albumsInfiniteQuery}
			sortBy={sortBy as ItemSortBy}
			sortDescending={sortDescending}
			jumpToLetter={jumpToLetter}
		/>
	)
}

export default AlbumsTab
