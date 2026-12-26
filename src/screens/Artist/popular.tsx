import type { RouteProp } from '@react-navigation/core'
import ArtistPopular from '../../components/Artist/popular'
import type { BaseStackParamList } from '../types'

export default function ArtistPopularScreen({
	route,
}: {
	route: RouteProp<BaseStackParamList, 'ArtistPopular'>
}): React.JSX.Element {
	return <ArtistPopular artist={route.params.artist} />
}
