import { describe, expect, it } from 'bun:test'
import { describeItem, leftovers, type FixtureItem } from '../../fixture-server/leftovers'

const playlist = (Id: string, Name: string): FixtureItem => ({ Id, Name, Type: 'Playlist' })

describe('fixture leftovers', () => {
	it('lists items named with a test prefix and leaves the seeded ones out', () => {
		const items = [
			playlist('1', 'Road Trip Mix'),
			playlist('2', 'issue-49 remove 1796660658444'),
			playlist('3', 'Scratch 43 edit mode'),
			playlist('4', 'review-653 probe'),
			playlist('5', 'Scratchpad'),
			playlist('6', 'My issue-49 copy'),
		]

		expect(leftovers(items).map(({ Id }) => Id)).toEqual(['2', '4', '3'])
	})

	it('lists an item visible to several users once', () => {
		const item = playlist('2', 'issue-49 delete 1')

		expect(leftovers([item, item])).toEqual([item])
	})

	it('describes an item on one tab-separated line', () => {
		const item = {
			...playlist('2', 'issue-49 remove 1'),
			DateCreated: '2026-12-07T21:54:19Z',
			ChildCount: 2,
		}

		expect(describeItem(item, 'demo')).toBe(
			'Playlist\t2\t2026-12-07T21:54:19Z\t2 items\tdemo\t"issue-49 remove 1"',
		)
	})
})
