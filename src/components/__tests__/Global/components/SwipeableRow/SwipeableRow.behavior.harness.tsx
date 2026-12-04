import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import SwipeableRow from '../../../../Global/components/SwipeableRow'
import {
	closeAllSwipeableRows,
	notifySwipeableRowOpened,
} from '../../../../Global/components/SwipeableRow/registery'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import type { QuickAction, SwipeAction } from '../../../../../hooks/gestures/types'

async function frameOf(element: React.ReactNode) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{ width: 300, flexDirection: 'row' }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	return view!.getFrame()
}

const content = <View layout={{ height: 64 }} />

const single: SwipeAction = { label: 'Fav', icon: 'heart', color: 'primary', onTrigger: fn() }
const menu: QuickAction[] = [
	{ label: 'Download', icon: 'download', color: 'primary', onPress: fn() },
	{ label: 'Queue', icon: 'playlist-plus', color: 'success', onPress: fn() },
]

describe('SwipeableRow', () => {
	it('keeps the row at the height of its content with single actions', async () => {
		const frame = await frameOf(
			<SwipeableRow leftAction={single} rightAction={single}>
				{content}
			</SwipeableRow>,
		)
		expect(frame.height).toBeCloseTo(64, 0)
		expect(frame.width).toBeCloseTo(300, 0)
	})

	it('keeps the row at the height of its content with quick-action menus', async () => {
		const frame = await frameOf(
			<SwipeableRow leftActions={menu} rightActions={menu}>
				{content}
			</SwipeableRow>,
		)
		expect(frame.height).toBeCloseTo(64, 0)
	})

	it('renders only the children when disabled', async () => {
		const frame = await frameOf(
			<SwipeableRow disabled leftActions={menu}>
				{content}
			</SwipeableRow>,
		)
		expect(frame.height).toBeCloseTo(64, 0)
	})

	it('closes other open rows through the registry without throwing', async () => {
		await frameOf(
			<>
				<SwipeableRow id='row-1' rightActions={menu}>
					{content}
				</SwipeableRow>
				<SwipeableRow id='row-2' rightActions={menu}>
					{content}
				</SwipeableRow>
			</>,
		)
		notifySwipeableRowOpened('row-1')
		expect(() => notifySwipeableRowOpened('row-2')).not.toThrow()
		expect(() => closeAllSwipeableRows()).not.toThrow()
	})
})
