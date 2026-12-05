export type SectionBase<ItemT> = { key?: string; data: readonly ItemT[] }

export type FlatSectionRow<ItemT, SectionT> =
	| { kind: 'header'; key: string; section: SectionT; sectionIndex: number }
	| {
			kind: 'item'
			key: string
			item: ItemT
			itemIndex: number
			section: SectionT
			sectionIndex: number
	  }

type SectionMeta = { header?: number; items: number[] }

const defaultKeyExtractor = (item: unknown, index: number) => {
	const record = item as { key?: unknown; id?: unknown } | null | undefined
	const key = record?.key ?? record?.id
	return key != null ? String(key) : String(index)
}

/** Flattens sections into header and item rows keyed like LegendList's SectionList. */
export function flattenSections<ItemT, SectionT extends SectionBase<ItemT>>(
	sections: readonly SectionT[],
	hasHeader: boolean,
	stickySectionHeadersEnabled: boolean,
	keyExtractor: (item: ItemT, index: number) => string = defaultKeyExtractor,
) {
	const data: FlatSectionRow<ItemT, SectionT>[] = []
	const sectionMeta: SectionMeta[] = []
	const stickyHeaderIndices: number[] = []
	sections.forEach((section, sectionIndex) => {
		const meta: SectionMeta = { items: [] }
		const sectionKey = section.key ?? `section-${sectionIndex}`
		if (hasHeader) {
			meta.header = data.length
			if (stickySectionHeadersEnabled) stickyHeaderIndices.push(data.length)
			data.push({ kind: 'header', key: `${sectionKey}:header`, section, sectionIndex })
		}
		section.data.forEach((item, itemIndex) => {
			meta.items.push(data.length)
			data.push({
				kind: 'item',
				key: `${sectionKey}:item:${keyExtractor(item, itemIndex)}`,
				item,
				itemIndex,
				section,
				sectionIndex,
			})
		})
		sectionMeta.push(meta)
	})
	return { data, sectionMeta, stickyHeaderIndices }
}
