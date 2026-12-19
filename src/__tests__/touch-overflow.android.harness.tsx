import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import RecycledList from '../components/Global/components/Lists/recycled-list'
import { usePressable } from '../theme/pressable'
import Icon from '../components/Global/components/icon'
import { ThemeProvider } from '../theme/ThemeProvider'
import { deviceServer } from './support/device-server'
import { displayScale } from './support/row-height'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function mount(overflow: 'visible' | 'hidden') {
	const onPress = fn()
	let parent: ViewRef | null = null
	let icon: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View layout={{ marginTop: 200, marginLeft: 100, flexDirection: 'row' }}>
				<View
					ref={(view) => {
						parent = view
					}}
					layout={{ overflow }}>
					<Icon
						name='heart'
						onPress={onPress}
						ref={(view) => {
							icon = view
						}}
					/>
				</View>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(icon!.getFrame().width).toBeGreaterThan(0))
	const parentFrame = parent!.getFrameInWindow()
	const iconFrame = icon!.getFrameInWindow()
	expect(iconFrame.x).toBeLessThan(parentFrame.x - 4)
	return {
		onPress,
		iconCenter: {
			x: (iconFrame.x + iconFrame.width / 2) * displayScale,
			y: (iconFrame.y + iconFrame.height / 2) * displayScale,
		},
		insideOverflow: {
			x: ((parentFrame.x + iconFrame.x) / 2) * displayScale,
			y: (iconFrame.y + iconFrame.height / 2) * displayScale,
		},
		outsideIcon: {
			x: (iconFrame.x - 6) * displayScale,
			y: (iconFrame.y + iconFrame.height / 2) * displayScale,
		},
	}
}

async function tap({ x, y }: { x: number; y: number }) {
	const response = await deviceServer('/motion', {
		method: 'POST',
		body: JSON.stringify({
			events: [
				{ action: 'DOWN', x, y, wait: 60 },
				{ action: 'UP', x, y },
			],
		}),
	})
	expect(await response.text()).toBe('ok')
	await sleep(300)
}

const ROW = 50
const OVERFLOW = 10

function Target({ onPress }: { onPress: () => void }) {
	const pressable = usePressable({ onPress })
	return (
		<View
			layout={{
				position: 'absolute',
				left: 10,
				top: ROW - 20,
				width: 60,
				height: 20 + OVERFLOW,
			}}
			gestureRecognizers={pressable}
		/>
	)
}

async function mountList() {
	const onPress = fn()
	let list: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(view) => {
					list = view
				}}
				layout={{ marginTop: 200, width: 300, height: 400 }}>
				<RecycledList
					data={['a', 'b', 'c']}
					keyExtractor={(item) => item}
					renderItem={({ item }) => (
						<View layout={{ height: ROW }}>
							{item === 'a' && <Target onPress={onPress} />}
						</View>
					)}
				/>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(list!.getFrameInWindow().width).toBeGreaterThan(0))
	const frame = list!.getFrameInWindow()
	return { onPress, x: (frame.x + 30) * displayScale, y: (frame.y + ROW) * displayScale }
}

describe('touches on children outside a parent on Android', () => {
	it('reaches a child that overflows its list row into the next row', async () => {
		const { onPress, x, y } = await mountList()
		await tap({ x, y: y + 5 * displayScale })
		expect(onPress).toHaveBeenCalledTimes(1)
	})

	it('does not reach it beyond its frame', async () => {
		const { onPress, x, y } = await mountList()
		await tap({ x, y: y + (OVERFLOW + 6) * displayScale })
		expect(onPress).not.toHaveBeenCalled()
	})

	it('reaches the icon at its centre', async () => {
		const { onPress, iconCenter } = await mount('visible')
		await tap(iconCenter)
		expect(onPress).toHaveBeenCalledTimes(1)
	})

	it('reaches an icon whose hit area lies outside a parent that does not clip', async () => {
		const { onPress, insideOverflow } = await mount('visible')
		await tap(insideOverflow)
		expect(onPress).toHaveBeenCalledTimes(1)
	})

	it('does not reach it outside a parent that clips', async () => {
		const { onPress, insideOverflow } = await mount('hidden')
		await tap(insideOverflow)
		expect(onPress).not.toHaveBeenCalled()
	})

	it('does not reach it outside its own frame', async () => {
		const { onPress, outsideIcon } = await mount('visible')
		await tap(outsideIcon)
		expect(onPress).not.toHaveBeenCalled()
	})
})
