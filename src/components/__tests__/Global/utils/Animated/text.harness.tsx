import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { useEffect, useState } from 'react'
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

let resizeCentered: (width: number) => void = () => {}

function CenteredTicker({
	title,
	onContainer,
	onProbe,
}: {
	title: string
	onContainer: (view: ViewRef | null) => void
	onProbe: (view: ViewRef | null) => void
}) {
	const [width, setWidth] = useState(CONTAINER_WIDTH)
	useEffect(() => {
		resizeCentered = setWidth
	}, [])
	return (
		<View ref={onContainer} layout={{ width, alignItems: 'center' }}>
			<Ticker testID='ticker' centered>
				<View ref={onProbe}>
					<JText fontWeight='6'>{title}</JText>
				</View>
			</Ticker>
		</View>
	)
}

async function mountCenteredTicker(title: string) {
	let container: ViewRef | null = null
	let probe: ViewRef | null = null
	await render(
		<ThemeProvider>
			<CenteredTicker
				title={title}
				onContainer={(node) => {
					container = node
				}}
				onProbe={(node) => {
					probe ??= node
				}}
			/>
		</ThemeProvider>,
	)
	await waitFor(() => expect(container!.getFrame().width).toBeGreaterThan(0))
	const centreOffset = () => {
		const box = container!.getFrameInWindow()
		const text = probe!.getFrameInWindow()
		return text.x + text.width / 2 - (box.x + box.width / 2)
	}
	return { container: container!, probe: probe!, centreOffset }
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

	it('keeps centred text in the middle when its container resizes', async () => {
		const { container, centreOffset } = await mountCenteredTicker('Suggestions')
		await waitFor(() => expect(Math.abs(centreOffset())).toBeLessThan(1))
		resizeCentered(CONTAINER_WIDTH * 2)
		await waitFor(() => expect(container.getFrame().width).toBeCloseTo(CONTAINER_WIDTH * 2, 0))
		await sleep(500)
		expect(Math.abs(centreOffset())).toBeLessThan(1)
	})
})
