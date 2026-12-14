import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewProps, type ViewRef } from 'nitro-ui-renderer'
import { hitTestID } from 'app-hittestprobe'
import RecycledList from '../components/Global/components/Lists/recycled-list'
import { usePressable } from '../theme/pressable'
import { ThemeProvider } from '../theme/ThemeProvider'

const SLOP = 40
const ROW = 50
const OVERFLOW = 10

function Target({ layout, ref }: { layout: ViewProps['layout']; ref?: React.Ref<ViewRef> }) {
	const pressable = usePressable({ onPress: () => {} })
	return <View ref={ref} testID='target' layout={layout} gestureRecognizers={pressable} />
}

async function mount(overflow: 'visible' | 'hidden') {
	let parent: ViewRef | null = null
	let target: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View layout={{ marginTop: 200, marginLeft: 100, flexDirection: 'row' }}>
				<View
					testID='parent'
					ref={(view) => {
						parent = view
					}}
					layout={{ overflow }}>
					<Target
						ref={(view) => {
							target = view
						}}
						layout={{ width: 2 * SLOP, height: 40, marginLeft: -SLOP }}
					/>
				</View>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(target!.getFrameInWindow().width).toBeGreaterThan(0))
	const parentFrame = parent!.getFrameInWindow()
	const hitArea = target!.getFrameInWindow()
	expect(hitArea.x).toBeLessThan(parentFrame.x - 4)
	const centreY = hitArea.y + hitArea.height / 2
	return {
		centre: { x: hitArea.x + hitArea.width / 2, y: centreY },
		insideOverflow: { x: (parentFrame.x + hitArea.x) / 2, y: centreY },
		outsideTarget: { x: hitArea.x - 6, y: centreY },
	}
}

async function mountList() {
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
						<View testID={`row-${item}`} layout={{ height: ROW }}>
							{item === 'a' && (
								<Target
									layout={{
										position: 'absolute',
										left: 10,
										top: ROW - 20,
										width: 60,
										height: 20 + OVERFLOW,
									}}
								/>
							)}
						</View>
					)}
				/>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(list!.getFrameInWindow().width).toBeGreaterThan(0))
	const frame = list!.getFrameInWindow()
	return { x: frame.x + 30, y: frame.y + ROW }
}

describe('touches on children outside a parent on iOS', () => {
	it('reaches the child at its centre', async () => {
		const { centre } = await mount('visible')
		expect(hitTestID(centre.x, centre.y)).toBe('target')
	})

	it('reaches a child whose hit area lies outside a parent that does not clip', async () => {
		const { insideOverflow } = await mount('visible')
		expect(hitTestID(insideOverflow.x, insideOverflow.y)).toBe('target')
	})

	it('does not reach it outside a parent that clips', async () => {
		const { insideOverflow } = await mount('hidden')
		expect(hitTestID(insideOverflow.x, insideOverflow.y)).not.toBe('target')
	})

	it('does not reach it outside its own frame', async () => {
		const { outsideTarget } = await mount('visible')
		expect(hitTestID(outsideTarget.x, outsideTarget.y)).not.toBe('target')
	})

	it('reaches a list row child inside its row', async () => {
		const { x, y } = await mountList()
		expect(hitTestID(x, y - 5)).toBe('target')
	})

	it('keeps a list row child dead where it overflows into the next row, like React Native', async () => {
		const { x, y } = await mountList()
		expect(hitTestID(x, y + 5)).toBe('row-b')
	})
})
