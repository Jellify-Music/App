import { createRef } from 'react'
import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import '../../../../../i18n'
import { labelWithText } from '../../../../../__tests__/support/labels'
import ItemSectionList from '../../../../Global/components/Lists/item-section-list'
import type { SectionListRef } from '../../../../Global/components/Lists/section-list'
import type { LibrarySectionListData } from '../../../../Global/types'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'

type Frame = { x: number; y: number; width: number; height: number }

const query = (data: LibrarySectionListData[] | undefined, isFetching: boolean) =>
	({
		data,
		isFetching,
		hasNextPage: false,
		hasPreviousPage: false,
		refetch: async () => {},
		fetchNextPage: async () => {},
		fetchPreviousPage: async () => {},
	}) as unknown as UseInfiniteQueryResult<LibrarySectionListData[], Error>

const contains = (outer: Frame, inner: Frame) =>
	inner.y >= outer.y - 0.5 && inner.y + inner.height <= outer.y + outer.height + 0.5

function ancestorFrames(view: ViewRef | undefined, stop: ViewRef): Frame[] {
	const frames: Frame[] = []
	for (let node = view; node && node !== stop; node = node.parent as ViewRef | undefined)
		frames.push(node.getFrameInWindow())
	return frames
}

describe('ItemSectionList', () => {
	for (const [state, data, isFetching] of [
		['empty', [], false],
		['loading', undefined, true],
	] as const) {
		it(`shows "No items" at the top of the list when ${state}`, async () => {
			const box = createRef<ViewRef>()
			const ref = createRef<SectionListRef>()
			await render(
				<ThemeProvider>
					<View ref={box} layout={{ width: 300, height: 400 }}>
						<ItemSectionList
							ref={ref}
							query={query(data as LibrarySectionListData[] | undefined, isFetching)}
							renderItem={() => <View />}
							sortDescending={false}
						/>
					</View>
				</ThemeProvider>,
			)
			await waitFor(() => {
				const label = labelWithText('No items')
				expect(label).toBeTruthy()
				const text = label!.getFrameInWindow()
				const origin = box.current!.getFrameInWindow()
				expect(text.height).toBeGreaterThan(10)
				expect(text.y - origin.y).toBeLessThan(1)
				const parent = (label!.parent as ViewRef).getFrameInWindow()
				expect(text.x + text.width / 2).toBeCloseTo(parent.x + parent.width / 2, 0)
				for (const frame of ancestorFrames(label!.parent as ViewRef, box.current!))
					expect(contains(frame, text)).toBe(true)
			})
		})
	}
})
