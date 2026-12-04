import { describe, expect, fn, it, render, waitFor } from 'nitro-ui-harness'
import { GestureRecognizerState, View, type ViewRef } from 'nitro-ui-renderer'
import Button from '../../../Global/utils/button'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { usePressable } from '../../../../theme/pressable'

async function frameOf(element: React.ReactNode) {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					view = node
				}}
				layout={{ alignSelf: 'flex-start' }}>
				{element}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
	return view!.getFrame()
}

describe('Button', () => {
	for (const [size, diameter] of [
		[undefined, 38],
		['sm', 34],
		['md', 38],
		['lg', 42],
	] as const) {
		it(`renders a circular button at size ${size} with equal dimensions`, async () => {
			const frame = await frameOf(<Button circular size={size} />)
			expect(frame.width).toBeCloseTo(diameter, 0)
			expect(frame.height).toBeCloseTo(diameter, 0)
		})
	}

	it('renders a non-circular button at the default height', async () => {
		const frame = await frameOf(<Button>Submit</Button>)
		expect(frame.height).toBeCloseTo(38, 0)
		expect(frame.width).toBeGreaterThan(38)
	})

	it('renders element children without wrapping them in text', async () => {
		const frame = await frameOf(
			<Button>
				<View layout={{ width: 100, height: 10 }} />
			</Button>,
		)
		expect(frame.width).toBeCloseTo(106, 0)
	})
})

function PressProbe({ onPress, onPressIn }: { onPress: () => void; onPressIn: () => void }) {
	globalThis.__pressRecognizers = usePressable({ onPress, onPressIn, scale: 0.875 })
	return null
}

declare global {
	var __pressRecognizers: ReturnType<typeof usePressable>
}

describe('usePressable', () => {
	it('calls onPressIn when the press begins and onPress when it ends', async () => {
		const onPress = fn()
		const onPressIn = fn()
		await render(<PressProbe onPress={onPress} onPressIn={onPressIn} />)
		const recognizer = globalThis.__pressRecognizers![0] as unknown as {
			onLongPress: (r: { state: GestureRecognizerState }, view: unknown) => void
		}
		const view = {
			animateSpring: (_d: number, _r: number, changes: () => void) => {
				changes()
				return { startAnimation: () => {} }
			},
			setScale: () => {},
			opacity: 1,
		}
		recognizer.onLongPress({ state: GestureRecognizerState.Began }, view)
		expect(onPressIn).toHaveBeenCalledTimes(1)
		expect(onPress).not.toHaveBeenCalled()
		recognizer.onLongPress({ state: GestureRecognizerState.Ended }, view)
		expect(onPress).toHaveBeenCalledTimes(1)
		recognizer.onLongPress({ state: GestureRecognizerState.Cancelled }, view)
		expect(onPress).toHaveBeenCalledTimes(1)
	})
})
