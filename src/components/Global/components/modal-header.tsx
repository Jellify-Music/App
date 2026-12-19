import { View } from 'nitro-ui-renderer'
import { BaseItemKind, type BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { getItemName } from '../../../utils/formatting/item-names'
import { supportedShadow } from '../../../utils/shadows'
import { useTheme } from '../../../theme/ThemeProvider'
import { Ticker } from '../utils/Animated/text'
import ItemImage from './image'
import JText from './text'

interface ModalHeaderProps {
	item: BaseItemDto
}

export default function ModalHeader({ item }: ModalHeaderProps) {
	const isArtist = !item.Type || item.Type === BaseItemKind.MusicArtist

	const { shadowColorSoft } = useTheme()

	return (
		<View
			layout={{
				flexDirection: 'row',
				gap: 7,
				padding: 13,
			}}
			style={{
				boxShadow: supportedShadow([
					{ offsetX: 0, offsetY: 6, blurRadius: 6, color: shadowColorSoft },
				]),
			}}>
			<ItemImage
				circular={isArtist}
				item={item}
				width='6'
				height='6'
				imageOptions={{ maxWidth: 250, maxHeight: 250, quality: 90 }}
				elevate
			/>

			<View layout={{ justifyContent: 'space-evenly', flex: 1 }}>
				<Ticker>
					<JText fontWeight='6' fontSize='4'>
						{getItemName(item)}
					</JText>
				</Ticker>

				{item?.ArtistItems && (
					<Ticker>
						<JText fontWeight='6' fontSize='3'>
							{getArtistNames(item)}
						</JText>
					</Ticker>
				)}
			</View>
		</View>
	)
}

function getArtistNames(item: BaseItemDto) {
	const artists = item.AlbumArtists ?? item.ArtistItems ?? []

	let names = ''

	if (artists.length > 2) {
		const displayedArtists = artists.slice(0, 2)
		names = displayedArtists.map((artist) => getItemName(artist)).join(' • ')
		names += ' • ...'
	} else {
		names = artists.map((artist) => getItemName(artist)).join(' • ') ?? ''
	}
	return names
}
