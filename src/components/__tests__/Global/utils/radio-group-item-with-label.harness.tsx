import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import RadioGroup from '../../../Global/components/radio-group'
import { RadioGroupItemWithLabel } from '../../../Global/utils/radio-group-item-with-label'

type Measurable = { getFrameInWindow(): { x: number; y: number; width: number; height: number } }

const centreY = (view: Measurable) => {
	const { y, height } = view.getFrameInWindow()
	return y + height / 2
}

describe('RadioGroupItemWithLabel', () => {
	for (const size of ['3', '4'] as const) {
		for (const label of ['Album', 'Date Added', 'Playlists']) {
			it(`centres the '${label}' label on the circle at size ${size}`, async () => {
				let circle: Measurable | null = null
				let text: Measurable | null = null
				await render(
					<ThemeProvider>
						<RadioGroup value='a'>
							<RadioGroupItemWithLabel
								size={size}
								value='a'
								label={label}
								circleRef={(node) => {
									circle = node
								}}
								labelRef={(node) => {
									text = node
								}}
							/>
						</RadioGroup>
					</ThemeProvider>,
				)
				await waitFor(() => expect(text!.getFrameInWindow().height).toBeGreaterThan(0))
				expect(Math.abs(centreY(text!) - centreY(circle!))).toBeLessThanOrEqual(0.5)
			})
		}
	}
})
