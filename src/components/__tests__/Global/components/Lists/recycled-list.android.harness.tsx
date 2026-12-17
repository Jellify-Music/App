import { createRef } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'
import RecycledList, {
	type RecycledListRef,
} from '../../../../Global/components/Lists/recycled-list'

const device = 'http://127.0.0.1:9879'

const shown = new Set<string>()

function Row({ label }: { label: string }) {
	return (
		<View
			ref={(view: ViewRef | null) => void (view && shown.add(label))}
			layout={{ height: 50 }}>
			<Text>{label}</Text>
		</View>
	)
}

function Rows({
	data,
	list,
	animated = false,
}: {
	data: string[]
	list?: React.RefObject<RecycledListRef | null>
	animated?: boolean
}) {
	return (
		<View layout={{ width: 300, height: 400 }}>
			<RecycledList
				ref={list}
				data={data}
				keyExtractor={(item) => item}
				renderItem={({ item }) => <Row label={item} />}
				animateChanges={animated}
			/>
		</View>
	)
}

const labels = (prefix: string, count: number) =>
	Array.from({ length: count }, (_, index) => `${prefix}-${index}`)

async function recreate() {
	expect((await fetch(`${device}/recreate`)).ok).toBe(true)
}

describe('RecycledList on Android', () => {
	it('applies later changes after the Activity is recreated during an animated change', async () => {
		shown.clear()
		const rows = labels('animated', 5)
		const view = await render(<Rows data={rows} animated />)
		await waitFor(() => expect(shown.has('animated-0')).toBe(true), { timeout: 5000 })
		expect((await fetch(`${device}/animator-scale/100`)).ok).toBe(true)
		try {
			await view.rerender(<Rows data={['inserted', ...rows]} animated />)
			await recreate()
		} finally {
			await fetch(`${device}/restore`)
		}
		await view.rerender(<Rows data={['after', 'inserted', ...rows]} animated />)
		await waitFor(() => expect(shown.has('after')).toBe(true), { timeout: 10000 })
	}, 90000)

	it('keeps updating when the Activity is recreated while it scrolls and changes', async () => {
		shown.clear()
		const list = createRef<RecycledListRef>()
		const rows = labels('scrolled', 100)
		const view = await render(<Rows data={rows} list={list} />)
		await waitFor(() => expect(shown.has('scrolled-0')).toBe(true), { timeout: 5000 })
		let step = 0
		const timer = setInterval(() => {
			step += 1
			list.current?.scrollToOffset({ offset: (step % 20) * 100, animated: step % 2 === 0 })
			void view.rerender(<Rows data={rows.slice(0, 80 + (step % 20))} list={list} />)
		}, 5)
		try {
			await recreate()
		} finally {
			clearInterval(timer)
		}
		await view.rerender(<Rows data={['after', ...rows]} list={list} />)
		list.current?.scrollToOffset({ offset: 0, animated: false })
		await waitFor(() => expect(shown.has('after')).toBe(true), { timeout: 10000 })
	}, 90000)
})
