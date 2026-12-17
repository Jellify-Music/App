import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'
import React, { isValidElement, useState } from 'react'
import { AnimatedList, type AnimatedListProps } from './Lists/utils'
import { useDisplayContext } from '../../../providers/Display/display-provider'
import { itemCardHeight, type ItemCardHeightProps } from './Card/height'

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
	// The exact width of a 104 pt card with its margins: iOS lays the cards out at this size after an animated change.
	estimatedItemSize = 108,
	slice = true,
	...props
}: HorizontalCardListProps): React.JSX.Element {
	const { horizontalItems } = useDisplayContext()

	const slicedData = slice ? data?.slice(0, horizontalItems) : data

	const measure = () =>
		Math.max(
			0,
			...slicedData.map((item, index) => {
				const card = renderItem({ item, index })
				return itemCardHeight(isValidElement<ItemCardHeightProps>(card) ? card.props : {})
			}),
		)

	const [measured, setMeasured] = useState(() => ({ data: slicedData, height: measure() }))
	let { height } = measured
	if (measured.data !== slicedData) {
		height = measure()
		setMeasured({ data: slicedData, height })
	}

	return (
		<AnimatedList<BaseItemDto>
			horizontal
			data={slicedData}
			renderItem={renderItem}
			estimatedItemSize={estimatedItemSize}
			itemLayoutAnimation
			contentPadding={{ left: 4, right: 4 }}
			layout={{ height, flex: 0 }}
			{...props}
		/>
	)
}
