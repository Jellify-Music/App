import {
	createElement,
	isValidElement,
	use,
	useImperativeHandle,
	useLayoutEffect,
	useRef,
	useState,
	type ComponentType,
	type ReactElement,
	type ReactNode,
	type Ref,
} from 'react'
import {
	ListDataSource,
	List as NativeList,
	type ListHandle,
	type ListItem,
	type ListProps as NativeListProps,
	type ListRenderers,
	type ListScrollEvent,
	View,
} from 'nitro-ui-renderer'
import { BottomTabBarHeightContext } from 'nitro-ui-navigation'
import { createEdgeReachedTracker } from './edge-reached'
import {
	KeyboardTapsContext,
	type KeyboardShouldPersistTaps,
} from '../../../../theme/keyboard-taps'
import { useScrollViewKeyboardTaps } from '../../../../theme/pressable'

export type RecycledListRenderItemInfo<T> = { item: T; index: number }

type Slot = ComponentType | ReactElement | null | undefined

export type RecycledListRef = {
	scrollToIndex: (params: {
		index: number
		animated?: boolean
		viewPosition?: number
		viewOffset?: number
	}) => void
	scrollToOffset: (params: { offset: number; animated?: boolean }) => void
	scrollToEnd: (params?: { animated?: boolean }) => void
}

export type RecycledListProps<T> = Pick<
	NativeListProps<Rows<T>>,
	| 'horizontal'
	| 'estimatedItemSize'
	| 'drawDistance'
	| 'contentPadding'
	| 'refreshControl'
	| 'showsVerticalScrollIndicator'
	| 'showsHorizontalScrollIndicator'
	| 'layout'
	| 'style'
	| 'testID'
> & {
	ref?: Ref<RecycledListRef>
	data: readonly T[]
	renderItem: (info: RecycledListRenderItemInfo<T>) => ReactNode
	keyExtractor: (item: T, index: number) => string
	getItemType?: (item: T, index: number) => string
	/** Indices into `data` of rows that pin to the top while scrolled past. */
	stickyHeaderIndices?: readonly number[]
	ListHeaderComponent?: Slot
	ListFooterComponent?: Slot
	ListEmptyComponent?: Slot
	onScroll?: (event: ListScrollEvent) => void
	onScrollBeginDrag?: () => void
	onStartReached?: (info: { distanceFromStart: number }) => void
	onStartReachedThreshold?: number
	onEndReached?: (info: { distanceFromEnd: number }) => void
	onEndReachedThreshold?: number
	/** Animates inserts, removals and moves when the data changes. */
	animateChanges?: boolean
	/** Row scrolled to when the list first shows data, offset by `initialScrollOffset` points. */
	initialScrollIndex?: number
	initialScrollOffset?: number
	/** Which taps reach the rows while the keyboard is open, as on a React Native ScrollView. Defaults to `never`. */
	keyboardShouldPersistTaps?: KeyboardShouldPersistTaps
}

type Row<T> = { item: T; index: number }

type SlotRow = { slot: Slot }

type Rows<T> = Record<string, Row<T> | SlotRow>

const HEADER = 'list-header'
const FOOTER = 'list-footer'
const EMPTY = 'list-empty'
const TAB_BAR_INSET = 'list-tab-bar-inset'
const ROW = 'row'

/** LegendList's default `drawDistance`. */
const DEFAULT_DRAW_DISTANCE = 250

const renderSlot = (slot: Slot): ReactNode =>
	slot == null ? null : isValidElement(slot) ? slot : createElement(slot)

const isSameRow = <T,>(before: ListItem<Rows<T>>, after: ListItem<Rows<T>>) => {
	const a = before.data
	const b = after.data
	if (a && 'slot' in a) return !!b && 'slot' in b && a.slot === b.slot
	if (!a || !b || 'slot' in b) return a === b
	return a.item === b.item && a.index === b.index
}

const rowType = (type: string | undefined) => (type === undefined ? ROW : `${ROW}:${type}`)

/**
 * A recycled native list with LegendList's props: rows are keyed by `keyExtractor`,
 * typed by `getItemType`, and header, footer and empty components render as their own rows.
 */
export default function RecycledList<T>({
	ref,
	data,
	renderItem,
	keyExtractor,
	getItemType,
	stickyHeaderIndices,
	ListHeaderComponent,
	ListFooterComponent,
	ListEmptyComponent,
	onScroll,
	onStartReached,
	onStartReachedThreshold,
	onEndReached,
	onEndReachedThreshold,
	animateChanges,
	initialScrollIndex,
	initialScrollOffset,
	keyboardShouldPersistTaps,
	drawDistance,
	...props
}: RecycledListProps<T>) {
	const [dataSource] = useState(
		() =>
			new ListDataSource<Rows<T>>({
				isContentEqualByType: new Proxy(
					{},
					{
						get: () => isSameRow<T>,
					},
				),
			}),
	)
	const native = useRef<ListHandle<Rows<T>>>(null)

	const hasHeader = !!ListHeaderComponent
	const hasFooter = !!ListFooterComponent
	const hasEmpty = !!ListEmptyComponent

	// On iOS a tab's content reaches under the tab bar, so the last row scrolls up clear of it.
	// The inset shrinks while the iOS 26 tab bar is minimized. Shrinking the list end with it pulls a list
	// scrolled to the end back up, which expands the bar again and repeats every frame, so it keeps its tallest height.
	const tabBarContextHeight = use(BottomTabBarHeightContext) ?? 0
	const [tallestTabBarHeight, setTallestTabBarHeight] = useState(tabBarContextHeight)
	if (tabBarContextHeight > tallestTabBarHeight) setTallestTabBarHeight(tabBarContextHeight)
	const tabBarHeight = props.horizontal ? 0 : Math.max(tabBarContextHeight, tallestTabBarHeight)
	const tabBarInset = tabBarHeight > 0 ? <View layout={{ height: tabBarHeight }} /> : null

	const rows = (() => {
		const items: ListItem<Rows<T>>[] = []
		if (hasHeader)
			items.push({ type: HEADER, key: HEADER, data: { slot: ListHeaderComponent } })
		if (data.length === 0 && hasEmpty)
			items.push({ type: EMPTY, key: EMPTY, data: { slot: ListEmptyComponent } })
		const keys = new Set<string>()
		data.forEach((item, index) => {
			const key = keyExtractor(item, index)
			items.push({
				type: rowType(getItemType?.(item, index)),
				key: keys.has(key) ? `${key}-${index}` : key,
				data: { item, index },
			})
			keys.add(key)
		})
		if (hasFooter)
			items.push({ type: FOOTER, key: FOOTER, data: { slot: ListFooterComponent } })
		if (tabBarInset)
			items.push({ type: TAB_BAR_INSET, key: TAB_BAR_INSET, data: { slot: tabBarInset } })
		return items
	})()

	const firstRow = hasHeader ? 1 : 0

	const afterHeader = hasHeader ? rows[1] : undefined
	const drawDistanceStartItem = afterHeader && { type: afterHeader.type, key: afterHeader.key }

	const stickyItems = stickyHeaderIndices
		?.map((index) => rows[index + firstRow])
		.filter((row) => row !== undefined)
		.map(({ type, key }) => ({ type, key }))

	const renderers = (() => {
		const renderRow: ListRenderers<Rows<T>>[string] = ({ item }) =>
			item.data && 'item' in item.data ? renderItem(item.data) : null
		return new Proxy({} as ListRenderers<Rows<T>>, {
			get: (_, type) =>
				type === HEADER
					? () => renderSlot(ListHeaderComponent)
					: type === FOOTER
						? () => renderSlot(ListFooterComponent)
						: type === EMPTY
							? () => renderSlot(ListEmptyComponent)
							: type === TAB_BAR_INSET
								? () => tabBarInset
								: renderRow,
		})
	})()

	const latest = useRef({
		dataLength: data.length,
		onScroll,
		onStartReached,
		onStartReachedThreshold,
		onEndReached,
		onEndReachedThreshold,
	})
	useLayoutEffect(() => {
		latest.current = {
			dataLength: data.length,
			onScroll,
			onStartReached,
			onStartReachedThreshold,
			onEndReached,
			onEndReachedThreshold,
		}
	})

	const tracker = useRef<ReturnType<typeof createEdgeReachedTracker>>(null)
	useLayoutEffect(() => {
		tracker.current = createEdgeReachedTracker(() => latest.current)
	}, [])

	useLayoutEffect(() => {
		dataSource.replaceData(rows, animateChanges ?? false)
	}, [dataSource, rows, animateChanges])

	const initialScrolled = useRef(false)
	useLayoutEffect(() => {
		if (initialScrolled.current || initialScrollIndex === undefined) return
		const row = rows[initialScrollIndex + firstRow]
		if (!row) return
		initialScrolled.current = true
		native.current?.scrollToItem(row, {
			animated: false,
			viewOffset: initialScrollOffset ?? 0,
		})
	}, [rows, firstRow, initialScrollIndex, initialScrollOffset])

	const handleScroll = (event: ListScrollEvent) => {
		latest.current.onScroll?.(event)
		tracker.current?.(event)
	}

	const listensToScroll = !!(onScroll || onStartReached || onEndReached)

	const keyboardTaps = useScrollViewKeyboardTaps(keyboardShouldPersistTaps)

	useImperativeHandle(
		ref,
		() => ({
			scrollToIndex: ({ index, animated, viewPosition, viewOffset }) => {
				const row = rows[index + firstRow]
				if (row) native.current?.scrollToItem(row, { animated, viewPosition, viewOffset })
			},
			scrollToOffset: ({ offset, animated }) =>
				native.current?.scrollToOffset(offset, { animated }),
			scrollToEnd: (params) => {
				const row = rows[rows.length - 1]
				if (row)
					native.current?.scrollToItem(row, {
						animated: params?.animated,
						viewPosition: 1,
					})
			},
		}),
		[rows, firstRow],
	)

	return (
		<KeyboardTapsContext value={keyboardTaps.keyboardShouldPersistTaps}>
			<NativeList
				{...props}
				ref={native}
				drawDistance={drawDistance ?? DEFAULT_DRAW_DISTANCE}
				drawDistanceStartItem={drawDistanceStartItem}
				dataSource={dataSource}
				renderers={renderers}
				stickyItems={stickyItems}
				onScroll={listensToScroll ? handleScroll : undefined}
				gestureRecognizers={keyboardTaps.gestureRecognizers}
			/>
		</KeyboardTapsContext>
	)
}
