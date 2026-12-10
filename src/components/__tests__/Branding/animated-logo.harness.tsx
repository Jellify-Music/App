import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import AnimatedJellifyLogo from '../../Branding/animated-logo'
import JellifyLogo from '../../Branding/logo'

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

describe('Jellify logo', () => {
	it('static logo defaults to 28 points', async () => {
		const frame = await frameOf(<JellifyLogo />)
		expect(frame.width).toBeCloseTo(28, 0)
		expect(frame.height).toBeCloseTo(28, 0)
	})

	for (const height of [120, 400]) {
		it(`animated logo fills what a ${height} point column leaves, as upstream's flex: 1 Svg`, async () => {
			let below: ViewRef | null = null
			const frame = await frameOf(
				<View layout={{ height }}>
					<AnimatedJellifyLogo rotateColor />
					<View
						ref={(node) => {
							below = node
						}}
						layout={{ height: 20 }}
					/>
				</View>,
			)
			expect(frame.width).toBeCloseTo(200, 0)
			expect(below!.getFrame().y).toBeCloseTo(height - 20, 0)
		})
	}

	it('animated logo mounts without animation', async () => {
		const frame = await frameOf(<AnimatedJellifyLogo animated={false} />)
		expect(frame.width).toBeCloseTo(200, 0)
	})
})
