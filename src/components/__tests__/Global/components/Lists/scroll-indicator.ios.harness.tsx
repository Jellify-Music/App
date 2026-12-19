import { createRef } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ListScrollEvent, type ViewRef } from 'nitro-ui-renderer'
import { type RecycledListRef } from '../../../../Global/components/Lists/recycled-list'
import List from '../../../../Global/components/Lists/utils'
import { displayScale } from '../../../../../__tests__/support/row-height'
import { deviceServer } from '../../../../../__tests__/support/device-server'

const BACKGROUND = 0x808080ff
const KNOB_INSET = 4.5
const rows = Array.from({ length: 400 }, (_, index) => ({ Id: `item-${index}` }))

let box: ViewRef | null = null
const list = createRef<RecycledListRef>()
let lastScroll = 0

function onScroll(_event: ListScrollEvent) {
	lastScroll = Date.now()
}

function differs(colour: string) {
	return [1, 3, 5].some(
		(index) => Math.abs(Number.parseInt(colour.slice(index, index + 2), 16) - 0x80) > 8,
	)
}

async function knobVisible() {
	const frame = box!.getFrameInWindow()
	const x = Math.round((frame.x + frame.width - KNOB_INSET) * displayScale)
	const top = Math.round(frame.y * displayScale)
	const bottom = Math.round((frame.y + frame.height) * displayScale) - 1
	const response = await deviceServer(`/simulator-screen-column/${x}/${top}/${bottom}`)
	expect(response.ok).toBe(true)
	const column = (await response.json()) as string[]
	return column.some(differs)
}

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms))
}

async function mountList() {
	await render(
		<View
			ref={(view) => {
				box = view
			}}
			layout={{ width: 380, height: 640, marginTop: 80 }}
			style={{ background: BACKGROUND }}>
			<List
				ref={list}
				data={rows}
				onScroll={onScroll}
				renderItem={({ item }) => (
					<View layout={{ height: 50 }}>
						<Text>{item.Id}</Text>
					</View>
				)}
			/>
		</View>,
	)
	await waitFor(() => expect(box).toBeTruthy())
	await sleep(2500)
}

/** Resolves `ms` after the last scroll event, once the scrolling has stopped. */
async function untilAfterScroll(ms: number) {
	while (Date.now() - lastScroll < 250) await sleep(50)
	await sleep(Math.max(0, lastScroll + ms - Date.now()))
}

describe('List self-drawn scroll indicator on iOS', () => {
	it('shows for an animated scrollToOffset, like the UIKit indicator', async () => {
		await mountList()
		expect(await knobVisible()).toBe(false)
		list.current?.scrollToOffset({ offset: 3000, animated: true })
		await sleep(300)
		expect(await knobVisible()).toBe(true)
		await sleep(2500)
	}, 60000)

	it('shows for an animated scrollToIndex, like the UIKit indicator', async () => {
		await mountList()
		list.current?.scrollToIndex({ index: 5, animated: true })
		await sleep(300)
		expect(await knobVisible()).toBe(true)
		await sleep(2500)
	}, 60000)

	it('stays hidden for a scroll that is not animated', async () => {
		await mountList()
		list.current?.scrollToOffset({ offset: 3000, animated: false })
		await sleep(300)
		expect(await knobVisible()).toBe(false)
		list.current?.scrollToIndex({ index: 5, animated: false })
		await sleep(300)
		expect(await knobVisible()).toBe(false)
	}, 60000)

	it('is still there 0.6 s after an animated scroll stops and gone 1.6 s after, like the UIKit indicator', async () => {
		await mountList()
		list.current?.scrollToOffset({ offset: 3000, animated: false })
		await sleep(3000)
		list.current?.scrollToOffset({ offset: 0, animated: true })
		await sleep(300)
		await untilAfterScroll(600)
		expect(await knobVisible()).toBe(true)
		await untilAfterScroll(1600)
		expect(await knobVisible()).toBe(false)
	}, 60000)
})
