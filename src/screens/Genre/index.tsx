import InfiniteItemList from '../../components/Global/components/Lists/item-list'
import { useGenreTracks } from '../../api/queries/genre'
import type { GenreProps } from '../types'

export default function GenreScreen({ route }: GenreProps) {
	const { genre } = route.params

	const tracksInfiniteQuery = useGenreTracks(genre)

	return <InfiniteItemList infiniteQuery={tracksInfiniteQuery} queue={genre} />
}
