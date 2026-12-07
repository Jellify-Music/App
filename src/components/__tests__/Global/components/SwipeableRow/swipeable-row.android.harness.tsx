import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import SwipeableRow from '../../../../Global/components/SwipeableRow'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import type { QuickAction } from '../../../../../hooks/gestures/types'
import { deviceServer } from '../../../../../__tests__/support/device-server'
import { displayScale } from '../../../../../__tests__/support/row-height'

const ACTION_SIZE = 48

const actions: QuickAction[] = [
	{ label: 'Favorite', icon: 'heart', color: 'primary', onPress: fn() },
	{ label: 'Queue', icon: 'playlist-plus', color: 'success', onPress: fn() },
]

async function mountRow() {
	const onLongPress = fn()
	let row: ViewRef | null = null
	let content: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(view) => {
					row = view
				}}
				layout={{ marginTop: 150, width: 300 }}>
				<SwipeableRow leftActions={actions} onLongPress={onLongPress}>
					<View
						ref={(view) => {
							content = view
						}}
						layout={{ height: 64 }}
					/>
				</SwipeableRow>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(row!.getFrame().height).toBeGreaterThan(0))
	const origin = row!.getFrameInWindow()
	return {
		onLongPress,
		x: (origin.x + 40) * displayScale,
		y: (origin.y + 32) * displayScale,
		offset: () => content!.getFrameInWindow().x - origin.x,
	}
}

async function motion(events: { action: string; x: number; y: number; wait?: number }[]) {
	const response = await deviceServer('/motion', {
		method: 'POST',
		body: JSON.stringify({ events }),
	})
	expect(await response.text()).toBe('ok')
}

describe('SwipeableRow on Android', () => {
	it('opens fully when the touch outlasts the long press while swiping', async () => {
		const { x, y, offset } = await mountRow()
		const step = 100
		const steps = 5
		await motion([
			{ action: 'DOWN', x, y, wait: 50 },
			...Array.from({ length: steps }, (_, index) => ({
				action: 'MOVE',
				x: x + step * (index + 1),
				y,
				wait: 50,
			})),
			{ action: 'MOVE', x: x + step * steps, y, wait: 600 },
			{ action: 'UP', x: x + step * steps, y },
		])
		await waitFor(() => expect(offset()).toBeCloseTo(ACTION_SIZE * actions.length, 0), {
			timeout: 3000,
		})
	})

	it('still long presses a row that is held without moving', async () => {
		const { x, y, offset, onLongPress } = await mountRow()
		await motion([
			{ action: 'DOWN', x, y, wait: 800 },
			{ action: 'UP', x, y },
		])
		await waitFor(() => expect(onLongPress).toHaveBeenCalledTimes(1), { timeout: 3000 })
		expect(offset()).toBeCloseTo(0, 0)
	})
})
