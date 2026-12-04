import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../../../theme/ThemeProvider'
import JText from '../../../../Global/components/text'
import { Ticker } from '../../../../Global/utils/Animated/text'

const LONG_TITLE = 'A very long track title that cannot possibly fit inside this narrow container'
const CONTAINER_WIDTH = 200

async function mountTicker(title: string) {
	let container: ViewRef | null = null
	let probe: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					container = node
				}}
				layout={{ width: CONTAINER_WIDTH }}>
				<Ticker testID='ticker'>
					<View
						ref={(node) => {
							probe ??= node
						}}>
						<JText fontWeight='6'>{title}</JText>
					</View>
				</Ticker>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(container!.getFrame().width).toBeGreaterThan(0))
	const offset = () => probe!.getFrameInWindow().x - container!.getFrameInWindow().x
	return { container: container!, probe: probe!, offset }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('Ticker', () => {
	it('does not move text that fits', async () => {
		const { container, offset } = await mountTicker('Short')
		await sleep(3000)
		expect(container.getFrame().width).toBeCloseTo(CONTAINER_WIDTH, 0)
		expect(offset()).toBeCloseTo(0, 0)
	})

	it('keeps the text on one line at its natural width and scrolls it after the delay', async () => {
		const { container, probe, offset } = await mountTicker(LONG_TITLE)
		expect(probe.getFrame().width).toBeGreaterThan(CONTAINER_WIDTH)
		expect(offset()).toBeCloseTo(0, 0)
		await sleep(1000)
		expect(offset()).toBeCloseTo(0, 0)
		await sleep(4000)
		expect(offset()).toBeLessThan(-20)
		expect(container.getFrame().width).toBeCloseTo(CONTAINER_WIDTH, 0)
	}, 15000)
})
