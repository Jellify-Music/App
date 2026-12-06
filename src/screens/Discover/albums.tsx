import InfiniteItemList from '../../components/Global/components/Lists/item-list'
import { useDiscoverAlbums } from '../../api/queries/suggestions'
import { useRecentlyAddedAlbums } from '../../api/queries/album'
import { DiscoverAlbumScreenType, type DiscoverAlbumsProps } from './types'

export default function DiscoverAlbums({ route }: DiscoverAlbumsProps): React.JSX.Element {
	const suggestedAlbumsQuery = useDiscoverAlbums()
	const recentlyAddedAlbumsQuery = useRecentlyAddedAlbums()

	const query =
		route.params.type === DiscoverAlbumScreenType.RecentlyAdded
			? recentlyAddedAlbumsQuery
			: suggestedAlbumsQuery

	return <InfiniteItemList infiniteQuery={query} />
}
