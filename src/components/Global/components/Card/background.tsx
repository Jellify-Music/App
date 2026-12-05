import { View } from 'nitro-ui-renderer'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import ItemImage from '../image'

interface ItemCardBackgroundProps {
	item: BaseItemDto
	squared?: boolean
}

export default function ItemCardBackground({ item, squared }: ItemCardBackgroundProps) {
	return (
		<View
			isUserInteractionEnabled={false}
			layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
			<ItemImage
				item={item}
				circular={!squared}
				width={'100%'}
				height={'100%'}
				imageOptions={{ maxWidth: 250, maxHeight: 250, quality: 100 }}
			/>
		</View>
	)
}
