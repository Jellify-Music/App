import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ListScrollEvent } from 'nitro-ui-renderer'
import { useEffect, useState } from 'react'
import List from '../../../../Global/components/Lists/utils'

const rows = Array.from({ length: 30 }, (_, index) => ({ Id: `row-${index}` }))

let offset = 0

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms))
}
let setRefreshing: (refreshing: boolean) => void = () => {}

function onScroll(event: ListScrollEvent) {
	offset = event.offset
}

function Programmatic({ initial = false }: { initial?: boolean }) {
	const [refreshing, update] = useState(initial)
	useEffect(() => {
		setRefreshing = update
	}, [])
	return (
		<View layout={{ width: 300, height: 400, marginTop: 100 }}>
			<List
				data={rows}
				renderItem={() => (
					<View layout={{ height: 50 }} style={{ background: 0x303030ff }} />
				)}
				onScroll={onScroll}
				refreshControl={{ refreshing, onRefresh: () => {} }}
			/>
		</View>
	)
}

describe('List refresh control on iOS', () => {
	it('scrolls the spinner into view when refreshing is set from code and back when it ends', async () => {
		offset = 0
		await render(<Programmatic />)
		expect(offset).toBe(0)
		setRefreshing(true)
		await sleep(1500)
		expect(offset).toBeLessThan(-30)
		setRefreshing(false)
		await waitFor(() => expect(offset).toBe(0))
	})

	it('scrolls the spinner into view when refreshing is already true as the list mounts', async () => {
		offset = 0
		await render(<Programmatic initial />)
		await sleep(1500)
		expect(offset).toBeLessThan(-30)
		setRefreshing(false)
		await waitFor(() => expect(offset).toBe(0))
	})
})
