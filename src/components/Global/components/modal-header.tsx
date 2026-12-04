import { getItemName } from '../../../utils/formatting/item-names'
import { BaseItemDto, BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import { XStack, YStack, SizableText } from 'tamagui'
import { Ticker } from '../utils/Animated/text'
import ItemImage from './image'

interface ModalHeaderProps {
	item: BaseItemDto
}

export default function ModalHeader({ item }: ModalHeaderProps) {
	const isArtist = !item.Type || item.Type === BaseItemKind.MusicArtist

	return (
		<XStack collapsable={false} gap='2' padding='3' boxShadow={'0 6px 6px 0 black25'}>
			<ItemImage
				circular={isArtist}
				item={item}
				width={'6'}
				height={'6'}
				imageOptions={{ maxWidth: 250, maxHeight: 250, quality: 90 }}
				elevate
			/>

			<YStack justifyContent='space-evenly' flex={1}>
				<Ticker>
					<SizableText fontWeight='6' fontSize='4'>
						{getItemName(item)}
					</SizableText>
				</Ticker>

				{item?.ArtistItems && (
					<Ticker>
						<SizableText fontWeight='6' fontSize={'3'}>
							{getArtistNames(item)}
						</SizableText>
					</Ticker>
				)}
			</YStack>
		</XStack>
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
