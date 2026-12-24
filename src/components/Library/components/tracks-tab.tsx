import useTracks from '../../../api/queries/track'
import Tracks from '../../Tracks/component'
import useLibraryStore from '../../../stores/library'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { SortOrder } from '@jellyfin/sdk/lib/generated-client'
import { useEffect } from 'react'
import {
	pageOfLetter,
	tracksListId,
	useStartPageOf,
	useTracksLetterIndex,
	useTracksStartPage,
} from '../../../api/queries/track/letter-index'
import { useJellifyLibrary } from '../../../stores/auth'

function TracksTab(): React.JSX.Element {
	const filters = useLibraryStore((state) => state.filters)
	const sortBy = useLibraryStore((state) => state.sortBy.tracks)
	const sortDescending = useLibraryStore((state) => {
		const sd = state.sortDescending as Record<string, boolean> | boolean
		if (typeof sd === 'boolean') return sd
		return sd?.tracks ?? false
	})
	const { isFavorites, isDownloaded, isUnplayed } = filters.tracks

	const showAlphabeticalSelector = sortBy === ItemSortBy.Name || sortBy === ItemSortBy.SortName

	// The server's letter index matches the list in ascending order, with no filter but favourites.
	const canJump =
		showAlphabeticalSelector &&
		!sortDescending &&
		!isDownloaded &&
		!isUnplayed &&
		!filters.tracks.genreIds?.length &&
		filters.tracks.yearMin == null &&
		filters.tracks.yearMax == null
	const { data: letterIndex } = useTracksLetterIndex(canJump, isFavorites === true)

	// A jump applies to this list only: another library, order or filter starts from the top.
	const [library] = useJellifyLibrary()
	const listId = tracksListId(library?.musicLibraryId, sortBy, sortDescending, filters.tracks)
	const jump = useTracksStartPage((state) => state.jump)
	const reset = useTracksStartPage((state) => state.reset)
	const jumpedPage = useStartPageOf(listId)

	const jumpToLetter = (letter: string) => {
		if (!canJump || !Array.isArray(letterIndex)) return false
		const page = pageOfLetter(letterIndex, letter)
		if (page === undefined) return false
		jump(listId, page)
		return true
	}

	const tracksInfiniteQuery = useTracks(
		sortBy as ItemSortBy,
		sortDescending ? SortOrder.Descending : SortOrder.Ascending,
		isFavorites,
		isUnplayed,
		listId,
	)

	// If the page a jump asked for fails to load, go back to the top of the list.
	const jumpFailed = jumpedPage > 0 && tracksInfiniteQuery.isError
	useEffect(() => {
		if (jumpFailed) reset()
	}, [jumpFailed, reset])

	return (
		<Tracks
			tracksInfiniteQuery={tracksInfiniteQuery}
			queue={isFavorites ? 'Favorite Tracks' : isDownloaded ? 'Downloaded Tracks' : 'Library'}
			showAlphabeticalSelector={showAlphabeticalSelector}
			sortBy={sortBy as ItemSortBy}
			sortDescending={sortDescending}
			jumpToLetter={jumpToLetter}
		/>
	)
}

export default TracksTab
