import { afterEach, beforeEach, describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import SwipeableRow from '../../../../Global/components/SwipeableRow'
import HideableArtwork from '../../../../Global/components/SwipeableRow/hideable-artwork'
import {
	closeAllSwipeableRows,
	notifySwipeableRowOpened,
} from '../../../../Global/components/SwipeableRow/registery'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import type { QuickAction, SwipeAction } from '../../../../../hooks/gestures/types'
import {
	hold,
	pressTestID,
	recognizerOf,
	recordPresses,
	stopRecordingPresses,
	viewOfTestID,
} from '../../../../../__tests__/support/press'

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

	describe('gestures', () => {
		beforeEach(() => recordPresses())
		afterEach(() => stopRecordingPresses())

		type Pan = { onPan: (recognizer: unknown, view: ViewRef) => void }

		const panOf = () => {
			for (let i = 0; i < 12; i++) {
				const recognizer = recognizerOf('', i) as unknown as Partial<Pan>
				if (recognizer.onPan) return recognizer as Pan
			}
			throw new Error('No pan recognizer')
		}

		function swipe(
			view: ViewRef,
			translationX: number,
			velocityX: number,
			states = [
				GestureRecognizerState.Began,
				GestureRecognizerState.Changed,
				GestureRecognizerState.Ended,
			],
		) {
			const pan = panOf()
			Object.defineProperties(pan, {
				translation: { value: () => ({ x: translationX, y: 0 }), configurable: true },
				velocity: { value: () => ({ x: velocityX, y: 0 }), configurable: true },
				location: { value: () => ({ x: 1, y: 1 }), configurable: true },
			})
			for (const state of states) {
				Object.defineProperty(pan, 'state', { value: state, configurable: true })
				pan.onPan(pan, view)
			}
		}

		async function renderRow(onPress: () => void, onQuick: () => void) {
			let column: ViewRef | null = null
			await render(
				<ThemeProvider>
					<View
						ref={(node) => {
							column = node
						}}
						layout={{ width: 300, flexDirection: 'row' }}>
						<SwipeableRow
							onPress={onPress}
							leftActions={[{ ...menu[0], onPress: onQuick }, menu[1]]}>
							{content}
						</SwipeableRow>
					</View>
				</ThemeProvider>,
			)
			await waitFor(() => expect(column!.getFrame().height).toBeGreaterThan(0))
			return column!
		}

		it('presses the row on a quick tap while closed', async () => {
			const onPress = fn()
			const view = await renderRow(onPress, fn())
			await hold(view, 30)
			expect(onPress).toHaveBeenCalledTimes(1)
		})

		it('swipes open, ignores row presses and runs a quick action button', async () => {
			const onPress = fn()
			const onQuick = fn()
			const view = await renderRow(onPress, onQuick)
			swipe(view, 100, 0)
			await new Promise((resolve) => setTimeout(resolve, 400))
			await hold(view, 30)
			expect(onPress).not.toHaveBeenCalled()
			pressTestID('quick-action-left-0')
			expect(onQuick).toHaveBeenCalledTimes(1)
		})

		for (const [side, dx] of [
			['leftAction', 100],
			['rightAction', -100],
		] as const) {
			it(`returns the row to rest after a swipe runs its ${side}`, async () => {
				const onTrigger = fn()
				let column: ViewRef | null = null
				let row: ViewRef | null = null
				await render(
					<ThemeProvider>
						<View
							ref={(node) => {
								column = node
							}}
							layout={{ width: 300, flexDirection: 'row' }}>
							<SwipeableRow {...{ [side]: { ...single, onTrigger } }}>
								<View
									ref={(node) => {
										row = node
									}}
									layout={{ height: 64, flexDirection: 'row' }}>
									<HideableArtwork item={{ Id: 'track', Type: 'Audio' }} />
								</View>
							</SwipeableRow>
						</View>
					</ThemeProvider>,
				)
				await waitFor(() => expect(column!.getFrame().height).toBeGreaterThan(0))
				swipe(column!, dx, 0)
				expect(onTrigger).toHaveBeenCalledTimes(1)
				await new Promise((resolve) => setTimeout(resolve, 400))
				expect(row!.parent!.translation.x).toBeCloseTo(0, 0)
				expect(onTrigger).toHaveBeenCalledTimes(1)
			})
		}

		it('fades the artwork back in only once the row is back at rest', async () => {
			let column: ViewRef | null = null
			let row: ViewRef | null = null
			await render(
				<ThemeProvider>
					<View
						ref={(node) => {
							column = node
						}}
						layout={{ width: 300, flexDirection: 'row' }}>
						<SwipeableRow leftAction={single}>
							<View
								ref={(node) => {
									row = node
								}}
								layout={{ height: 64, flexDirection: 'row' }}>
								<HideableArtwork
									testID='artwork'
									item={{ Id: 'track', Type: 'Audio' }}
								/>
							</View>
						</SwipeableRow>
					</View>
				</ThemeProvider>,
			)
			await waitFor(() => expect(column!.getFrame().height).toBeGreaterThan(0))
			const artwork = viewOfTestID('artwork')!
			const foreground = row!.parent!
			swipe(column!, 100, 0, [GestureRecognizerState.Began, GestureRecognizerState.Changed])
			await new Promise((resolve) => setTimeout(resolve, 400))
			expect(artwork.opacity).toBeCloseTo(0, 2)
			const released = Date.now()
			swipe(column!, 100, 0, [GestureRecognizerState.Ended])
			const samples: { at: number; opacity: number; tx: number }[] = []
			while (Date.now() - released < 3000 && samples.at(-1)?.opacity !== 1) {
				samples.push({
					at: Date.now() - released,
					opacity: artwork.opacity,
					tx: foreground.translation.x,
				})
				await new Promise((resolve) => setTimeout(resolve, 4))
			}
			const rising = samples.findIndex((sample) => sample.opacity > 0.001)
			expect(rising).toBeGreaterThanOrEqual(0)
			expect(samples[rising]!.at).toBeGreaterThanOrEqual(160)
			expect(Math.abs(samples[rising]!.tx)).toBeLessThan(1)
			expect(samples.at(-1)!.opacity).toBeCloseTo(1, 2)
		})

		it('closes an open row through the registry so presses reach the row again', async () => {
			const onPress = fn()
			const view = await renderRow(onPress, fn())
			swipe(view, 100, 0)
			await new Promise((resolve) => setTimeout(resolve, 400))
			closeAllSwipeableRows()
			await new Promise((resolve) => setTimeout(resolve, 400))
			await hold(view, 30)
			expect(onPress).toHaveBeenCalledTimes(1)
		})
	})
})
