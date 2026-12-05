import { useImperativeHandle, useRef, type ReactNode, type Ref } from 'react'
import { Platform } from 'nitro-ui-core'
import RecycledList, { type RecycledListProps, type RecycledListRef } from './recycled-list'
import { flattenSections, type FlatSectionRow, type SectionBase } from './flatten-sections'

export type SectionListRenderItemInfo<ItemT, SectionT> = {
	item: ItemT
	index: number
	section: SectionT
}

export type SectionListRef = RecycledListRef & {
	scrollToLocation: (params: {
		sectionIndex: number
		itemIndex: number
		animated?: boolean
		viewPosition?: number
		viewOffset?: number
	}) => void
}

type ItemOf<SectionT extends SectionBase<unknown>> = SectionT['data'][number]

export type SectionListProps<SectionT extends SectionBase<unknown>> = Omit<
	RecycledListProps<FlatSectionRow<ItemOf<SectionT>, SectionT>>,
	'ref' | 'data' | 'renderItem' | 'keyExtractor' | 'getItemType' | 'stickyHeaderIndices'
> & {
	ref?: Ref<SectionListRef>
	sections: readonly SectionT[]
	renderItem: (info: SectionListRenderItemInfo<ItemOf<SectionT>, SectionT>) => ReactNode
	renderSectionHeader?: (info: { section: SectionT }) => ReactNode
	stickySectionHeadersEnabled?: boolean
	keyExtractor?: (item: ItemOf<SectionT>, index: number) => string
}

const rowKey = (row: { key: string }) => row.key

const rowKind = (row: { kind: string }) => row.kind

/** LegendList's SectionList on {@link RecycledList}: sticky section headers and `scrollToLocation`. */
export default function SectionList<SectionT extends SectionBase<unknown>>({
	ref,
	sections,
	renderItem,
	renderSectionHeader,
	stickySectionHeadersEnabled,
	keyExtractor,
	...props
}: SectionListProps<SectionT>) {
	const list = useRef<RecycledListRef>(null)

	const hasSectionHeader = renderSectionHeader !== undefined
	const sticky = stickySectionHeadersEnabled ?? Platform.OS === 'ios'

	const { data, sectionMeta, stickyHeaderIndices } = flattenSections(
		sections,
		hasSectionHeader,
		!props.horizontal && sticky,
		keyExtractor,
	)

	useImperativeHandle(
		ref,
		() => ({
			scrollToIndex: (params) => list.current?.scrollToIndex(params),
			scrollToOffset: (params) => list.current?.scrollToOffset(params),
			scrollToEnd: (params) => list.current?.scrollToEnd(params),
			scrollToLocation: ({ sectionIndex, itemIndex, ...params }) => {
				const meta = sectionMeta[sectionIndex]
				if (!meta) return
				const index =
					itemIndex === -1 ? (meta.header ?? meta.items[0]) : meta.items[itemIndex]
				if (index === undefined) return
				list.current?.scrollToIndex({ index, ...params })
			},
		}),
		[sectionMeta],
	)

	const renderRow = ({ item: row }: { item: FlatSectionRow<ItemOf<SectionT>, SectionT> }) =>
		row.kind === 'header'
			? (renderSectionHeader?.({ section: row.section }) ?? null)
			: renderItem({ item: row.item, index: row.itemIndex, section: row.section })

	return (
		<RecycledList
			{...props}
			ref={list}
			data={data}
			keyExtractor={rowKey}
			getItemType={rowKind}
			stickyHeaderIndices={stickyHeaderIndices}
			renderItem={renderRow}
		/>
	)
}
