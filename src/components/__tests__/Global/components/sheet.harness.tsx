import { useState } from 'react'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Text, View, type ViewRef } from 'nitro-ui-renderer'
import { Sheet } from '../../../Global/components/sheet'
import { ThemeProvider } from '../../../../theme/ThemeProvider'

let closed = 0
let setOpenFromTest: ((open: boolean) => void) | undefined

let setHeightFromTest: ((height: number) => void) | undefined

function Harness({
	mode,
	initialOpen = true,
	initialHeight = 800,
}: {
	mode: 'fit' | 'percent'
	initialOpen?: boolean
	initialHeight?: number
}) {
	const [height, setHeight] = useState(initialHeight)
	setHeightFromTest = setHeight
	const [open, setOpen] = useState(initialOpen)
	setOpenFromTest = setOpen
	return (
		<ThemeProvider>
			<View layout={{ width: 400, height }}>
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

const contentTop = () => content?.getFrameInWindow().y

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

	it('opens when reopened while the close slide is still running', async () => {
		content = null
		await render(<Harness mode='percent' />)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
		setOpenFromTest?.(false)
		await new Promise((resolve) => setTimeout(resolve, 120))
		setOpenFromTest?.(true)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
		await new Promise((resolve) => setTimeout(resolve, 800))
		expect(contentTop()).toBeCloseTo(RESTING_TOP, 0)
	})

	it('opens when reopened after it was hidden', async () => {
		content = null
		await render(<Harness mode='percent' />)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
		setOpenFromTest?.(false)
		await waitFor(() => expect(content).toBeNull())
		setOpenFromTest?.(true)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
	})

	it('ends open after rapid open and close toggles', async () => {
		content = null
		await render(<Harness mode='percent' />)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
		for (let i = 0; i < 6; i++) {
			setOpenFromTest?.(false)
			await new Promise((resolve) => setTimeout(resolve, 40 + i * 60))
			setOpenFromTest?.(true)
			await new Promise((resolve) => setTimeout(resolve, 40))
		}
		await new Promise((resolve) => setTimeout(resolve, 900))
		expect(contentTop()).toBeCloseTo(RESTING_TOP, 0)
	})

	it('stays open when asked to open twice', async () => {
		content = null
		await render(<Harness mode='percent' initialOpen={false} />)
		setOpenFromTest?.(true)
		setOpenFromTest?.(true)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
	})

	it('opens once the container has a size when opened before layout', async () => {
		content = null
		await render(<Harness mode='percent' initialHeight={0} />)
		await new Promise((resolve) => setTimeout(resolve, 300))
		setHeightFromTest?.(800)
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
	})

	it('can be closed and opened again many times', async () => {
		content = null
		await render(<Harness mode='percent' />)
		for (let i = 0; i < 3; i++) {
			await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
			setOpenFromTest?.(false)
			await waitFor(() => expect(content).toBeNull())
			setOpenFromTest?.(true)
		}
		await waitFor(() => expect(content?.getFrameInWindow().y).toBeCloseTo(RESTING_TOP, 0))
	})
})
