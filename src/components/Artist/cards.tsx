import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { View } from 'unistyles'
import ItemCard from '../Global/components/Card'
import type { CardSize } from '../Global/components/Card/types'
import navigationRef from '../../screens/navigation'

export function AlbumGridRow({ albums, size }: { albums: BaseItemDto[]; size: CardSize }) {
	return (
		<View layout={{ flexDirection: 'row', paddingHorizontal: 5, gap: 3 }}>
			{albums.map((album) => (
				<ItemCard
					key={album.Id}
					testID={`artist-album-${album.Id}`}
					item={album}
					size={size}
					caption={album.Name}
					subCaption={album.ProductionYear?.toString()}
					captionAlign='left'
					onPress={() => navigationRef.dispatch(StackActions.push('Album', { album }))}
				/>
			))}
		</View>
	)
}
