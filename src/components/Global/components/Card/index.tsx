import { type BaseItemDto, BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import warmItemContext from '../../../../utils/fetching/item-context'
import { usePerformanceMonitor } from '../../../../hooks/use-performance-monitor'
import { usePressable } from '../../../../theme/pressable'
import { useTheme } from '../../../../theme/ThemeProvider'
import { BUTTON_PRESS_STYLES } from '../../../../configs/styling/elements'
import { supportedShadow } from '../../../../utils/shadows'
import type { SpringPreset } from '../../utils/sheet'
import ItemContextMenu from '../../../Context/item-menu'
import ItemCardBackground from './background'
import ItemCardCaption from './caption'
import ItemCardFooter from './footer'
import AlbumDownloadIndicator from '../DownloadIndicator/album'
import type { CardCaptionAlign, CardSize } from './types'
import { View } from 'unistyles'
import { themed } from '../../../../theme/styles'

interface CardProps {
	caption?: string | null | undefined
	subCaption?: string | null | undefined
	item: BaseItemDto
	captionAlign?: CardCaptionAlign
	/** Single source of truth for the card's width/height; the caption is capped to the same width */
	size?: CardSize
	onPress?: (() => void) | undefined
	testID?: string | undefined
	marginHorizontal?: number | undefined
}

/** `bouncy` {duration: 400, bounce: 0.5} from `@tamagui/animation-helpers@3.3.3`; the duration puts the undamped period at 0.4 s with NitroUI's omega = 4.6 / (dampingRatio * duration). */
const BOUNCY: SpringPreset = { duration: 0.586, dampingRatio: 0.5 }

/**
 * Displays an item as a card.
 *
 * This is used on the Home Screen and in the Search and Library Tabs.
 *
 * @param props
 */
export default function ItemCard({
	caption,
	subCaption,
	item,
	onPress,
	captionAlign = 'center',
	size = 104,
	testID,
	marginHorizontal,
}: CardProps) {
	usePerformanceMonitor('ItemCard', 2)

	const { shadowColor } = useTheme()

	const squared = item.Type !== BaseItemKind.MusicArtist

	const pressable = usePressable({
		onPress,
		onPressIn: () => warmItemContext(item),
		scale: BUTTON_PRESS_STYLES.press,
		spring: BOUNCY,
	})

	return (
		<ItemContextMenu
			item={item}
			layout={{
				alignItems: 'center',
				gap: 2,
				marginHorizontal: 2,
				paddingTop: 7,
			}}>
			<View
				testID={testID}
				gestureRecognizers={pressable}
				layout={{
					width: size,
					height: size,
					overflow: 'hidden',
					...(marginHorizontal === undefined ? {} : { marginHorizontal }),
				}}
				style={[
					themed.background('background'),
					{
						cornerRadius: squared ? 5 : 50,
						boxShadow: supportedShadow([
							{
								offsetX: 0,
								offsetY: 1,
								blurRadius: 10,
								color: shadowColor,
							},
						]),
					},
				]}>
				<ItemCardBackground item={item} squared={squared} />
				<ItemCardFooter type={item.Type ?? BaseItemKind.Audio} size={size} />
				{item.Type === BaseItemKind.MusicAlbum && (
					<View
						isUserInteractionEnabled={false}
						layout={{ position: 'absolute', top: 4, right: 4 }}>
						<AlbumDownloadIndicator album={item} badge />
					</View>
				)}
			</View>
			<ItemCardCaption
				captionAlign={captionAlign}
				caption={caption}
				subCaption={subCaption}
				width={size}
			/>
		</ItemContextMenu>
	)
}
