import { ItemIdKeyExtractor, ItemKeyExtractor } from '../../../../utils/parsing/key-extractor'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client'
import RecycledList, { type RecycledListProps } from './recycled-list'
import { useReducedMotion } from '../../../../hooks/use-reduced-motion'

type ListType = (BaseItemDto | string | number) | BaseItemDto

type ListProps<T extends ListType> = Omit<RecycledListProps<T>, 'keyExtractor' | 'animateChanges'>

/**
 * A generic list component that wraps the {@link RecycledList} component and provides
 * default key extraction from the {@link ItemKeyExtractor} and recycling behavior.
 *
 * This list component does not apply any spacing of its own, so rows, headers, and footers
 * are responsible for their own horizontal padding.
 *
 * @param param0 The props for the list component
 * @returns The rendered list component
 */
export default function List<T extends ListType>(props: ListProps<T>) {
	return <RecycledList<T> {...props} keyExtractor={ItemKeyExtractor} />
}

export type AnimatedListProps<T extends ListType> = Omit<
	RecycledListProps<T>,
	'keyExtractor' | 'animateChanges'
> & {
	itemLayoutAnimation?: boolean
}

/**
 * An animated variant of {@link List}: with `itemLayoutAnimation`, inserts, removals
 * and moves animate natively.
 *
 * {@link AnimatedListProps.itemLayoutAnimation} controls the layout animation for each item in the list,
 * but will be disabled if the user has enabled reduced motion preferences.
 *
 * Items are keyed by {@link ItemIdKeyExtractor} so they keep their key when the list reorders,
 * which means the list must not contain the same item twice.
 *
 * @param param0 The props for the list component
 * @returns The rendered list component
 */
export function AnimatedList<T extends ListType>({
	itemLayoutAnimation,
	...props
}: AnimatedListProps<T>) {
	const reducedMotion = useReducedMotion()

	return (
		<RecycledList<T>
			{...props}
			keyExtractor={ItemIdKeyExtractor}
			animateChanges={!reducedMotion && !!itemLayoutAnimation}
		/>
	)
}
