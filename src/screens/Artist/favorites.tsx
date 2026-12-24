import type { RouteProp } from '@react-navigation/core'
import ArtistFavorites from '../../components/Artist/favorites'
import type { BaseStackParamList } from '../types'

export default function ArtistFavoritesScreen({
	route,
}: {
	route: RouteProp<BaseStackParamList, 'ArtistFavorites'>
}): React.JSX.Element {
	return <ArtistFavorites artist={route.params.artist} />
}
