import { View } from 'nitro-ui-renderer'
import { type BaseItemDto, BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models'
import warmItemContext from '../../../../utils/fetching/item-context'
import { usePerformanceMonitor } from '../../../../hooks/use-performance-monitor'
import { backgroundColorClass } from '../../../../theme/classes'
import { usePressable } from '../../../../theme/pressable'
import {
	colorTokens,
	radiusTokens,
	sizeTokens,
	spaceTokens,
	type SpaceToken,
} from '../../../../theme/tokens'
import { BUTTON_PRESS_STYLES } from '../../../../configs/styling/elements'
import { supportedShadow } from '../../../../utils/shadows'
import type { SpringPreset } from '../../utils/sheet'
import ItemCardBackground from './background'
import ItemCardCaption from './caption'
import ItemCardFooter from './footer'
import type { CardCaptionAlign, CardSizeToken } from './types'

interface CardProps {
	caption?: string | null | undefined
	subCaption?: string | null | undefined
	item: BaseItemDto
	captionAlign?: CardCaptionAlign
	/** Single source of truth for the card's width/height; the caption is capped to the same width */
	size?: CardSizeToken
	onPress?: (() => void) | undefined
	onLongPress?: (() => void) | undefined
	testID?: string | undefined
	marginHorizontal?: SpaceToken | undefined
}

/** `bouncy` {duration: 400, bounce: 0.5} from `@tamagui/animation-helpers@3.3.3`; the duration puts the undamped period at 0.4 s with NitroUI's omega = 4.6 / (dampingRatio * duration). */
const BOUNCY: SpringPreset = { duration: 0.586, dampingRatio: 0.5 }

const shadow = [{ offsetX: 0, offsetY: 1, blurRadius: 10, color: colorTokens.black75 }] as const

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
	onLongPress,
	captionAlign = 'center',
	size = '10',
	testID,
	marginHorizontal,
}: CardProps) {
	usePerformanceMonitor('ItemCard', 2)

	const squared = item.Type !== BaseItemKind.MusicArtist

	const pressable = usePressable({
		onPress,
		onLongPress,
		onPressIn: () => warmItemContext(item),
		scale: BUTTON_PRESS_STYLES.press,
		spring: BOUNCY,
	})

	return (
		<View
			layout={{
				alignItems: 'center',
				gap: spaceTokens['1'],
				marginHorizontal: spaceTokens['1'],
				paddingTop: spaceTokens['2'],
			}}>
			<View
				testID={testID}
				className={backgroundColorClass.background}
				gestureRecognizers={pressable}
				layout={{
					width: sizeTokens[size],
					height: sizeTokens[size],
					overflow: 'hidden',
					...(marginHorizontal === undefined
						? {}
						: { marginHorizontal: spaceTokens[marginHorizontal] }),
				}}
				style={{
					cornerRadius: squared ? radiusTokens['2'] : radiusTokens['12'],
					boxShadow: supportedShadow(shadow),
				}}>
				<ItemCardBackground item={item} squared={squared} />
				<ItemCardFooter type={item.Type ?? BaseItemKind.Audio} size={size} />
			</View>
			<ItemCardCaption
				captionAlign={captionAlign}
				caption={caption}
				subCaption={subCaption}
				width={size}
			/>
		</View>
	)
}
