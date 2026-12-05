import { describe, expect, test } from 'bun:test'
import { flattenSections } from '../../../../Global/components/Lists/flatten-sections'

const sections = [
	{ title: 'A', data: [{ Id: 'a1' }, { Id: 'a2' }] },
	{ title: 'B', data: [{ Id: 'b1' }] },
	{ title: 'C', key: 'c', data: [] },
]

describe('flattenSections', () => {
	test('keys header and item rows like LegendList, with index keys for items without key or id', () => {
		const { data } = flattenSections(sections, true, true)
		expect(data.map((row) => row.key)).toEqual([
			'section-0:header',
			'section-0:item:0',
			'section-0:item:1',
			'section-1:header',
			'section-1:item:0',
			'c:header',
		])
	})

	test('records header and item positions and sticky header indices', () => {
		const { sectionMeta, stickyHeaderIndices } = flattenSections(sections, true, true)
		expect(sectionMeta).toEqual([
			{ header: 0, items: [1, 2] },
			{ header: 3, items: [4] },
			{ header: 5, items: [] },
		])
		expect(stickyHeaderIndices).toEqual([0, 3, 5])
	})

	test('skips headers without a header renderer and sticky indices when disabled', () => {
		const withoutHeaders = flattenSections(sections, false, true)
		expect(withoutHeaders.data.every((row) => row.kind === 'item')).toBe(true)
		expect(withoutHeaders.stickyHeaderIndices).toEqual([])
		expect(flattenSections(sections, true, false).stickyHeaderIndices).toEqual([])
	})

	test('uses the key extractor for item keys', () => {
		const { data } = flattenSections(sections, false, false, (item: { Id: string }) => item.Id)
		expect(data.map((row) => row.key)).toEqual([
			'section-0:item:a1',
			'section-0:item:a2',
			'section-1:item:b1',
		])
	})
})
