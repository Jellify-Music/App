import {
	createContext,
	use,
	useImperativeHandle,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
	type Ref,
} from 'react'
import { View, type ViewProps, type ViewRef } from 'nitro-ui-renderer'
import { useLongPressGesture } from '../../../../hooks/gestures'
import { useReducedMotion } from '../../../../hooks/use-reduced-motion'
import { itemDraxViewProps as defaultItemDraxViewProps } from '../../../../configs/styling/drax'
import type { DragItemProps } from '../../../../hooks/gestures/reorder'
import RecycledList, {
	type RecycledListProps,
	type RecycledListRef,
	type RecycledListRenderItemInfo,
} from './recycled-list'
import { ReorderController, type ReorderHost } from './reorder-controller'
import { sameItems, type ReorderEvent } from './reorder-geometry'
import { defaultListItemLongPressDelay } from './reorder-params'

export type { ReorderEvent } from './reorder-geometry'

type ReorderableListProps<T> = Omit<
	RecycledListProps<T>,
	'ref' | 'estimatedItemSize' | 'animateChanges'
> & {
	ref?: Ref<RecycledListRef>
	/** Rows must all be this tall: slots, shifts and auto-scroll are computed from it. */
	itemHeight: number
	itemDraxViewProps?: Partial<DragItemProps>
	longPressDelay?: number
	onReorder: (event: ReorderEvent<T>) => unknown
	onDragStart?: (info: { index: number; item: T }) => void
	onDragEnd?: (info: { index: number; item: T; toIndex: number; cancelled: boolean }) => void
}

type RowRegistry = Pick<ReorderController<unknown>, 'registerHandle' | 'registerRow'>

const RowContext = createContext<{ controller: RowRegistry; index: number } | null>(null)

const NO_LAYOUT = { flex: 1 } as const

type ReorderHandleProps = Omit<ViewProps, 'gestureRecognizers'> & {
	/** Extra points around the handle that still start a drag. */
	hitSlop?: number
}

/**
 * The area of a row that starts a drag, like drax's `DraxHandle`. Outside a list row (such as in
 * the hover copy) it renders as a plain view.
 */
export function ReorderHandle({
	hitSlop,
	ref: _ref,
	...props
}: ReorderHandleProps & { ref?: never }) {
	const row = use(RowContext)
	const register = (view: ViewRef | null) =>
		view ? row?.controller.registerHandle(row.index, view, hitSlop) : undefined
	return <View {...props} ref={register} />
}

function ReorderRow({
	index,
	controller,
	children,
}: {
	index: number
	controller: RowRegistry
	children: ReactNode
}) {
	const register = (view: ViewRef | null) =>
		view ? controller.registerRow(index, view) : undefined
	return (
		<RowContext value={{ controller, index }}>
			<View ref={register}>{children}</View>
		</RowContext>
	)
}

/**
 * Drag-to-reorder list on {@link RecycledList}: a long press on a {@link ReorderHandle} lifts the
 * row into a hover copy that follows the finger, the other rows shift to make room, and the list
 * auto-scrolls near its edges. `onReorder` receives the moved data and the from and to indexes.
 */
export default function ReorderableList<T>({
	ref,
	data,
	renderItem,
	itemHeight,
	itemDraxViewProps,
	longPressDelay,
	onReorder,
	onDragStart,
	onDragEnd,
	onScroll,
	layout,
	...props
}: ReorderableListProps<T>) {
	const list = useRef<RecycledListRef>(null)
	const [hover, setHover] = useState<RecycledListRenderItemInfo<T> | null>(null)
	const reducedMotion = useReducedMotion()
	const hoverStyle = (itemDraxViewProps ?? defaultItemDraxViewProps).hoverStyle

	const host: ReorderHost<T> = {
		data: () => data,
		itemHeight: () => itemHeight,
		hoverStyle: () => ({
			opacity: hoverStyle?.opacity ?? 1,
			scale: hoverStyle?.transform?.[0]?.scale ?? 1,
		}),
		reducedMotion: () => reducedMotion,
		showHover: (index) => setHover(index === null ? null : { item: data[index] as T, index }),
		scrollToOffset: (offset) => list.current?.scrollToOffset({ offset, animated: true }),
		onReorder,
		onDragStart,
		onDragEnd,
	}

	const [controller] = useState(() => new ReorderController<T>())

	useLayoutEffect(() => {
		controller.setHost(host)
	})

	useLayoutEffect(() => () => controller.dispose(), [controller])

	const previous = useRef(data)
	useLayoutEffect(() => {
		if (!sameItems(previous.current, data)) controller.dataChanged()
		previous.current = data
	}, [data, controller])

	useImperativeHandle(
		ref,
		() => ({
			scrollToIndex: (params) => list.current?.scrollToIndex(params),
			scrollToOffset: (params) => list.current?.scrollToOffset(params),
			scrollToEnd: (params) => list.current?.scrollToEnd(params),
		}),
		[],
	)

	const press = useLongPressGesture({
		minDuration: longPressDelay ?? defaultListItemLongPressDelay,
		maxDistance: Infinity,
		shouldBegin: (e) => controller.handleAt(e.x, e.y) !== undefined,
		onActivate: (e) => {
			const index = controller.handleAt(e.x, e.y)
			if (index !== undefined) controller.begin(index, e.y)
		},
		onUpdate: (e) => controller.update(e.y),
		onDeactivate: () => controller.end(false),
		onTouchesCancel: () => controller.end(true),
	})

	const handleScroll = (event: Parameters<NonNullable<typeof onScroll>>[0]) => {
		controller.onScroll(event)
		onScroll?.(event)
	}

	return (
		<View
			ref={(view) => controller.setContainer(view)}
			layout={layout ?? NO_LAYOUT}
			gestureRecognizers={press.recognizers}>
			<RecycledList<T>
				{...props}
				ref={list}
				data={data}
				layout={NO_LAYOUT}
				estimatedItemSize={itemHeight}
				renderItem={(info) => (
					<ReorderRow index={info.index} controller={controller}>
						{renderItem(info)}
					</ReorderRow>
				)}
				onScroll={handleScroll}
			/>
			{hover && (
				<View
					ref={(view) => controller.setHoverView(view)}
					isUserInteractionEnabled={false}
					layout={{
						position: 'absolute',
						left: 0,
						right: 0,
						top: 0,
						height: itemHeight,
					}}>
					{renderItem(hover)}
				</View>
			)}
		</View>
	)
}
