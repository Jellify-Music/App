import {
	SectionList as NativeSectionList,
	type SectionBase,
	type SectionListHandle,
	type SectionListProps as NativeSectionListProps,
} from 'nitro-ui-renderer'
import { DEFAULT_DRAW_DISTANCE, renderSlot } from './recycled-list'
import { useTabBarInset } from './tab-bar-inset'
import {
	KeyboardTapsContext,
	type KeyboardShouldPersistTaps,
} from '../../../../theme/keyboard-taps'
import { useScrollViewKeyboardTaps } from '../../../../theme/pressable'

export type { SectionListRenderItemInfo } from 'nitro-ui-renderer'

export type SectionListRef = SectionListHandle

export type SectionListProps<SectionT extends SectionBase<unknown>> = Omit<
	NativeSectionListProps<SectionT>,
	'gestureRecognizers'
> & {
	/** Which taps reach the rows while the keyboard is open, as on a React Native ScrollView. Defaults to `never`. */
	keyboardShouldPersistTaps?: KeyboardShouldPersistTaps
}

/**
 * NitroUI's SectionList with the app's list defaults: LegendList's `drawDistance`, the tab bar inset after
 * the footer and `keyboardShouldPersistTaps`.
 */
export default function SectionList<SectionT extends SectionBase<unknown>>({
	ListFooterComponent,
	keyboardShouldPersistTaps,
	drawDistance,
	...props
}: SectionListProps<SectionT>) {
	const tabBarInset = useTabBarInset(props.horizontal)
	const keyboardTaps = useScrollViewKeyboardTaps(keyboardShouldPersistTaps)

	const footer = tabBarInset ? (
		<>
			{renderSlot(ListFooterComponent)}
			{tabBarInset}
		</>
	) : (
		ListFooterComponent
	)

	return (
		<KeyboardTapsContext value={keyboardTaps.keyboardShouldPersistTaps}>
			<NativeSectionList<SectionT>
				{...props}
				drawDistance={drawDistance ?? DEFAULT_DRAW_DISTANCE}
				ListFooterComponent={footer}
				gestureRecognizers={keyboardTaps.gestureRecognizers}
			/>
		</KeyboardTapsContext>
	)
}
