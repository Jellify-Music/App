import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { StackActions } from '@react-navigation/core'
import { View } from 'unistyles'
import ItemCard from '../Global/components/Card'
import type { CardSize } from '../Global/components/Card/types'
import Icon from '../Global/components/icon'
import ItemImage from '../Global/components/image'
import JText from '../Global/components/text'
import { usePressable } from '../../theme/pressable'
import { FULL_RADIUS, themed } from '../../theme/styles'
import { sizableTextMetrics } from '../../theme/tokens'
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

interface RadioCardProps {
	artist: BaseItemDto
	caption: string
	size?: CardSize
	onPress: () => void
}

export function RadioCard({ artist, caption, size = 104, onPress }: RadioCardProps) {
	const press = usePressable({ onPress, opacity: 0.6 })

	return (
		<View
			testID='artist-radio-card'
			gestureRecognizers={press}
			layout={{ marginHorizontal: 2, paddingTop: 7, gap: 2, width: size }}>
			<View layout={{ width: size, height: size }}>
				<ItemImage item={artist} width={size} height={size} />
				<View
					style={[themed.background('background75'), { cornerRadius: FULL_RADIUS }]}
					layout={{
						position: 'absolute',
						right: 6,
						bottom: 6,
						width: 36,
						height: 36,
						alignItems: 'center',
						justifyContent: 'center',
					}}>
					<Icon name='access-point' color='success' />
				</View>
			</View>
			<JText fontSize='2' fontWeight='6' numberOfLines={2} {...sizableTextMetrics('2')}>
				{caption}
			</JText>
		</View>
	)
}

/** The radio as a plain list row, the same size as the playlist rows under it. */
export function RadioRow({ artist, caption, onPress }: Omit<RadioCardProps, 'size'>) {
	const press = usePressable({ onPress, opacity: 0.5 })

	return (
		<View
			testID='artist-radio-row'
			gestureRecognizers={press}
			style={themed.background('background')}
			layout={{ flexDirection: 'row', alignItems: 'center', padding: 7 }}>
			<ItemImage
				item={artist}
				width='4'
				height='4'
				elevate
				containerMargin={{ marginRight: 7 }}
			/>
			<View layout={{ flex: 1 }}>
				<JText fontSize='2' fontWeight='6' numberOfLines={1} {...sizableTextMetrics('2')}>
					{caption}
				</JText>
			</View>
			<Icon name='access-point' color='success' />
		</View>
	)
}
