import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import React from 'react'
import { AnimatedList, type AnimatedListProps } from './Lists/utils'
import { useDisplayContext } from '../../../providers/Display/display-provider'
import { sizableTextLineBox, sizeTokens, spaceTokens } from '../../../theme/tokens'

const CARD_HEIGHT = spaceTokens['2'] + sizeTokens['10'] + spaceTokens['1'] + sizableTextLineBox * 2

type HorizontalCardListProps = AnimatedListProps<BaseItemDto> & {
	slice?: boolean
}

/**
 * Displays a horizontal list of ItemCards
 *
 * @param slice Whether to cap the list at the display's `horizontalItems`
 * (15, or 30 on wide screens). Defaults to `true` - pass `false` to show every item
 */
export default function HorizontalCardList({
	data,
	renderItem,
	estimatedItemSize = 100,
	slice = true,
	...props
}: HorizontalCardListProps): React.JSX.Element {
	const { horizontalItems } = useDisplayContext()

	const slicedData = slice ? data?.slice(0, horizontalItems) : data

	return (
		<AnimatedList<BaseItemDto>
			horizontal
			data={slicedData}
			renderItem={renderItem}
			estimatedItemSize={estimatedItemSize}
			itemLayoutAnimation
			contentPadding={{ left: 4, right: 4 }}
			layout={{ height: CARD_HEIGHT, flex: 0, overflow: 'hidden' }}
			{...props}
		/>
	)
}
