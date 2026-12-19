import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import List from '../../../../Global/components/Lists/utils'
import { displayScale } from '../../../../../__tests__/support/row-height'
import { deviceServer } from '../../../../../__tests__/support/device-server'

/** Rows are dark, so the first light pixel of the column is the indicator's disc. */
function isLight(colour: string) {
	return [1, 3, 5].every((index) => Number.parseInt(colour.slice(index, index + 2), 16) >= 0xd0)
}

const ROW_HEIGHT = 50

let box: ViewRef | null = null
let refreshes = 0

function settle() {
	return new Promise((resolve) => setTimeout(resolve, 1000))
}

function Pullable({ rows, pullBelowContent }: { rows: number; pullBelowContent?: boolean }) {
	return (
		<View
			ref={(view) => {
				box = view
			}}
			layout={{ width: 300, height: 520, marginTop: 120 }}
			style={{ background: 0x000000ff }}>
			<List
				data={Array.from({ length: rows }, (_, index) => ({ Id: `row-${index}` }))}
				renderItem={() => (
					<View layout={{ height: ROW_HEIGHT }} style={{ background: 0x303030ff }} />
				)}
				refreshControl={{
					refreshing: false,
					onRefresh: () => {
						refreshes += 1
					},
					pullBelowContent,
				}}
			/>
		</View>
	)
}

/** Holds a pull from `from` to `to` points below the list's top; returns the disc's top in points below the list's top, or -1 when no indicator shows. */
async function pulledDiscTop(rows: number, from: number, to: number, pullBelowContent?: boolean) {
	box = null
	refreshes = 0
	await render(<Pullable rows={rows} pullBelowContent={pullBelowContent} />)
	await waitFor(() => expect(box).toBeTruthy())
	await settle()
	const frame = box!.getFrameInWindow()
	const x = Math.round((frame.x + frame.width / 2) * displayScale)
	const top = Math.round(frame.y * displayScale)
	const bottom = Math.round((frame.y + frame.height) * displayScale) - 1
	const below = (points: number) => top + Math.round(points * displayScale)
	expect((await deviceServer(`/hold-drag/${x}/${below(from)}/${below(to)}/10`)).ok).toBe(true)
	try {
		await new Promise((resolve) => setTimeout(resolve, 500))
		const response = await deviceServer(`/screen-column/${x}/${top}/${bottom}`)
		expect(response.ok).toBe(true)
		const disc = ((await response.json()) as string[]).findIndex(isLight)
		return disc < 0 ? -1 : disc / displayScale
	} finally {
		await deviceServer(`/release/${x}/${below(to)}`)
		await settle()
	}
}

describe('List pull-to-refresh drag on Android', () => {
	it('follows a pull on rows that fit at half the rate of a scrollable list, like React Native', async () => {
		const scrollable = await pulledDiscTop(40, 40, 160)
		const fitting = await pulledDiscTop(3, 40, 160)
		expect(scrollable - fitting).toBeGreaterThan(24)
	}, 90000)

	it('shows no indicator and starts no refresh for a pull below rows that fit when pullBelowContent is false, like a React Native ScrollView as tall as its content', async () => {
		expect(await pulledDiscTop(3, 200, 320, false)).toBe(-1)
		expect(refreshes).toBe(0)
	}, 90000)

	it('follows a pull below rows that fit at full rate and refreshes by default, like a React Native list that fills its parent', async () => {
		const onRows = await pulledDiscTop(3, 40, 160)
		const belowRows = await pulledDiscTop(3, 200, 320)
		expect(belowRows - onRows).toBeGreaterThan(24)
		expect(refreshes).toBe(1)
	}, 90000)

	it('refreshes for a pull on rows that fit', async () => {
		expect(await pulledDiscTop(3, 40, 300, false)).toBeGreaterThanOrEqual(0)
		expect(refreshes).toBe(1)
	}, 90000)

	it('refreshes for a pull on a list that scrolls', async () => {
		expect(await pulledDiscTop(40, 40, 160)).toBeGreaterThanOrEqual(0)
		expect(refreshes).toBe(1)
	}, 90000)
})
