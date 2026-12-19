import { createRef } from 'react'
import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'
import type { RecycledListRef } from '../../../../Global/components/Lists/recycled-list'
import SectionList, { type SectionListRef } from '../../../../Global/components/Lists/section-list'
import List from '../../../../Global/components/Lists/utils'

const ROW_HEIGHT = 50
const VIEWPORT = 400

const rowsOf = (count: number) => Array.from({ length: count }, (_, index) => `row-${index}`)

const settle = () => new Promise((resolve) => setTimeout(resolve, 150))

type Props = {
	data: string[]
	onStartReached?: (info: { distanceFromStart: number }) => void
	onEndReached?: (info: { distanceFromEnd: number }) => void
	onEndReachedThreshold?: number
}

const list = (ref: React.RefObject<RecycledListRef | null>, props: Props) => (
	<View layout={{ width: 300, height: VIEWPORT }}>
		<List
			ref={ref}
			estimatedItemSize={ROW_HEIGHT}
			renderItem={({ item }) => (
				<View layout={{ height: ROW_HEIGHT }}>
					<Text>{item as string}</Text>
				</View>
			)}
			{...props}
		/>
	</View>
)

const contentLength = (rows: number) => rows * ROW_HEIGHT

describe('List edge reached', () => {
	it('fires start once at the top and end once within half a viewport of the end', async () => {
		const ref = createRef<RecycledListRef>()
		const onStartReached = fn()
		const onEndReached = fn((_: { distanceFromEnd: number }) => {})
		await render(list(ref, { data: rowsOf(200), onStartReached, onEndReached }))
		await waitFor(() => expect(onStartReached).toHaveBeenCalledTimes(1))
		ref.current!.scrollToOffset({ offset: 10, animated: false })
		await settle()
		expect(onStartReached).toHaveBeenCalledTimes(1)
		expect(onEndReached).not.toHaveBeenCalled()
		ref.current!.scrollToOffset({
			offset: contentLength(200) - VIEWPORT - 150,
			animated: false,
		})
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
		expect(onEndReached.mock.calls[0]![0].distanceFromEnd).toBeLessThan(VIEWPORT / 2)
	})

	it('fires again after leaving the threshold', async () => {
		const ref = createRef<RecycledListRef>()
		const onEndReached = fn()
		await render(list(ref, { data: rowsOf(200), onEndReached }))
		await settle()
		const nearEnd = contentLength(200) - VIEWPORT - 100
		ref.current!.scrollToOffset({ offset: nearEnd, animated: false })
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
		ref.current!.scrollToOffset({ offset: nearEnd - 2000, animated: false })
		await settle()
		ref.current!.scrollToOffset({ offset: nearEnd, animated: false })
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(2))
	})

	it('treats content shorter than the viewport as at the end, and fires again when the data length changes', async () => {
		const ref = createRef<RecycledListRef>()
		const onEndReached = fn()
		const result = await render(list(ref, { data: rowsOf(3), onEndReached }))
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
		await result.rerender(list(ref, { data: rowsOf(4), onEndReached }))
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(2))
	})

	it('honours a custom end threshold', async () => {
		const ref = createRef<RecycledListRef>()
		const onEndReached = fn()
		await render(list(ref, { data: rowsOf(200), onEndReached, onEndReachedThreshold: 0.1 }))
		await settle()
		const end = contentLength(200) - VIEWPORT
		ref.current!.scrollToOffset({ offset: end - 80, animated: false })
		await settle()
		expect(onEndReached).not.toHaveBeenCalled()
		ref.current!.scrollToOffset({ offset: end - 20, animated: false })
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
	})

	it('stays silent without data and fires once the data arrives', async () => {
		const ref = createRef<RecycledListRef>()
		const onEndReached = fn()
		const result = await render(list(ref, { data: [], onEndReached }))
		await settle()
		expect(onEndReached).not.toHaveBeenCalled()
		await result.rerender(list(ref, { data: rowsOf(3), onEndReached }))
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
	})
})

describe('SectionList edge reached and slots', () => {
	const sections = (count: number, rows: number) =>
		Array.from({ length: count }, (_, index) => ({
			key: `s${index}`,
			title: `S${index}`,
			data: rowsOf(rows),
		}))

	const sectionList = (props: {
		ref?: React.RefObject<SectionListRef | null>
		count: number
		rows?: number
		onEndReached?: () => void
		empty?: React.ReactElement
		footer?: (title: string) => React.ReactElement
	}) => (
		<View layout={{ width: 300, height: VIEWPORT }}>
			<SectionList
				ref={props.ref}
				sections={sections(props.count, props.rows ?? 2)}
				estimatedItemSize={ROW_HEIGHT}
				renderSectionHeader={({ section }) => <Text>{section.title}</Text>}
				renderSectionFooter={
					props.footer && (({ section }) => props.footer!(section.title))
				}
				renderItem={({ item }) => (
					<View layout={{ height: ROW_HEIGHT }}>
						<Text>{item as string}</Text>
					</View>
				)}
				ListEmptyComponent={props.empty}
				onEndReached={props.onEndReached}
			/>
		</View>
	)

	it('renders the empty component without sections and pages once short sections arrive', async () => {
		const onEndReached = fn()
		const empty = createRef<ViewRef>()
		const result = await render(
			sectionList({
				count: 0,
				onEndReached,
				empty: <View ref={empty} layout={{ height: 10 }} />,
			}),
		)
		await waitFor(() => expect(empty.current).toBeTruthy())
		await settle()
		expect(onEndReached).not.toHaveBeenCalled()
		await result.rerender(sectionList({ count: 2, onEndReached }))
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
	})

	it('pages at the end of long sections', async () => {
		const ref = createRef<SectionListRef>()
		const onEndReached = fn()
		await render(sectionList({ ref, count: 5, rows: 20, onEndReached }))
		await settle()
		expect(onEndReached).not.toHaveBeenCalled()
		ref.current!.scrollToEnd({ animated: false })
		await waitFor(() => expect(onEndReached).toHaveBeenCalledTimes(1))
	})

	it('renders a footer after each section', async () => {
		const footers = new Set<string>()
		await render(
			sectionList({
				count: 2,
				footer: (title) => (
					<View
						ref={(view) => void (view && footers.add(title))}
						layout={{ height: 10 }}
					/>
				),
			}),
		)
		await waitFor(() => expect([...footers].sort()).toEqual(['S0', 'S1']))
	})
})
