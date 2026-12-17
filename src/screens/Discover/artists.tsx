import InfiniteItemList from '../../components/Global/components/Lists/item-list'
import { useDiscoverArtists } from '../../api/queries/suggestions'

export default function SuggestedArtists(): React.JSX.Element {
	const query = useDiscoverArtists()

	return <InfiniteItemList infiniteQuery={query} />
}
