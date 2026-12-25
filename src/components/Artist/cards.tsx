import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { View } from 'unistyles'
import ItemCard from '../Global/components/Card'
import type { CardSize } from '../Global/components/Card/types'
import navigationRef from '../../screens/navigation'

/**
 * An album's card. A function rather than a component, as `HorizontalCardList` takes its height
 * from the card's own props.
 */
export function albumCard(album: BaseItemDto, size?: CardSize) {
	return (
		<ItemCard
			key={album.Id}
			testID={`artist-album-${album.Id}`}
			item={album}
			// Left to the card's own size when not given
			{...(size !== undefined ? { size } : {})}
			caption={album.Name}
			subCaption={album.ProductionYear?.toString()}
			captionAlign='left'
			onPress={() => navigationRef.dispatch(StackActions.push('Album', { album }))}
		/>
	)
}

export function AlbumGridRow({ albums, size }: { albums: BaseItemDto[]; size: CardSize }) {
	return (
		<View layout={{ flexDirection: 'row', paddingHorizontal: 5, gap: 3 }}>
			{albums.map((album) => albumCard(album, size))}
		</View>
	)
}
