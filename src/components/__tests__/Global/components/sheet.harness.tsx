import { useState } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'
import { Sheet } from '../../../Global/components/sheet'
import { ThemeProvider } from '../../../../theme/ThemeProvider'

let closed = 0
let setOpenFromTest: ((open: boolean) => void) | undefined

function Harness({ mode, initialOpen = true }: { mode: 'fit' | 'percent'; initialOpen?: boolean }) {
	const [open, setOpen] = useState(initialOpen)
	setOpenFromTest = setOpen
	return (
		<ThemeProvider>
			<View layout={{ width: 400, height: 800 }}>
				<Sheet
					open={open}
					snapPointsMode={mode}
					snapPoints={mode === 'percent' ? [85] : undefined}
					modal
					dismissOnOverlayPress
					dismissOnSnapToBottom
					onOpenChange={(next) => {
						if (!next) closed += 1
						setOpen(next)
					}}
					transition='quickLessBouncy'>
					<Sheet.Overlay transition='medium' opacity='0.5 enter:0 exit:0' />
					<Sheet.Background backgroundColor='background' />
					<Sheet.Container>
						<View
							testID='sheet-content'
							ref={(node) => {
								content = node
							}}
							layout={{ height: 200 }}>
							<Text>Sheet</Text>
						</View>
					</Sheet.Container>
				</Sheet>
			</View>
		</ThemeProvider>
	)
}

let content: ViewRef | null = null

const SCREEN_HEIGHT = 800
/** One 120 Hz frame. Zero-delay timers sample tens of thousands of times a second and exhaust the Hermes heap. */
const SAMPLE_MS = 8
const RESTING_TOP = SCREEN_HEIGHT * 0.15

const sampleTops = async (durationMs: number) => {
	const tops: number[] = []
	const started = Date.now()
	while (Date.now() - started < durationMs) {
		tops.push(content?.getFrameInWindow().y ?? Number.NaN)
		await new Promise((resolve) => setTimeout(resolve, SAMPLE_MS))
	}
	return tops
}

const midSlide = (tops: number[]) =>
	new Set(
		tops.filter((top) => top > RESTING_TOP + 20 && top < SCREEN_HEIGHT - 20).map(Math.round),
	)

describe('Sheet', () => {
	it('fit mode sizes the sheet to its content and rests at the bottom', async () => {
		await render(<Harness mode='fit' />)
		await waitFor(() => expect(content?.getFrame().height).toBe(200))
		await waitFor(() => {
			const frame = content!.getFrameInWindow()
			expect(frame.y + frame.height).toBeCloseTo(800, 0)
		})
	})

	it('percent mode fills 85 percent of the screen', async () => {
		await render(<Harness mode='percent' />)
		await waitFor(() => {
			const frame = content!.getFrameInWindow()
			expect(frame.y).toBeCloseTo(800 * 0.15, 0)
		})
	})

	it('slides up from the bottom instead of appearing at once', async () => {
		content = null
		await render(<Harness mode='percent' />)
		await waitFor(() => expect(content).not.toBeNull())
		const tops = await sampleTops(1000)
		expect(midSlide(tops).size).toBeGreaterThan(1)
		expect(tops[tops.length - 1]).toBeCloseTo(RESTING_TOP, 0)
		const onScreen = tops.filter((top) => top <= SCREEN_HEIGHT + 1)
		expect(onScreen).toEqual([...onScreen].sort((a, b) => b - a))
	})

	it('slides back down before unmounting when closed', async () => {
		content = null
		await render(<Harness mode='percent' />)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
		setOpenFromTest?.(false)
		const tops = await sampleTops(1000)
		expect(midSlide(tops).size).toBeGreaterThan(1)
		await waitFor(() => expect(content).toBeNull())
	})

	it('renders nothing while closed', async () => {
		content = null
		await render(<Harness mode='fit' initialOpen={false} />)
		expect(content).toBeNull()
	})
})
