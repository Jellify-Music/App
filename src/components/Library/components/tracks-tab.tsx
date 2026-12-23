import useTracks from '../../../api/queries/track'
import Tracks from '../../Tracks/component'
import useLibraryStore from '../../../stores/library'
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by'
import { SortOrder } from '@jellyfin/sdk/lib/generated-client'
import {
	pageOfLetter,
	useTracksLetterIndex,
	useTracksStartPage,
} from '../../../api/queries/track/letter-index'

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
	const setStartPage = useTracksStartPage((state) => state.setStartPage)

	const jumpToLetter = (letter: string) => {
		if (!canJump || !Array.isArray(letterIndex)) return false
		const page = pageOfLetter(letterIndex, letter)
		if (page === undefined) return false
		setStartPage(page)
		return true
	}

	const tracksInfiniteQuery = useTracks(
		sortBy as ItemSortBy,
		sortDescending ? SortOrder.Descending : SortOrder.Ascending,
		isFavorites,
		isUnplayed,
	)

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
