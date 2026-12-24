import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { transitions, useAnimatedValue, type Animated } from 'app-animations'
import { View, type ViewRef } from 'nitro-ui-renderer'
import { labelWithText } from '../../../__tests__/support/labels'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import LyricLineItem from '../../Lyrics/components/line-item'

describe('Lyric line', () => {
	it('stands out while it is the current line', async () => {
		let current: Animated.Value | undefined
		function Line() {
			const index = useAnimatedValue(0)
			current = index
			return (
				<View layout={{ width: 300 }}>
					<LyricLineItem
						item={{ startTime: 0, text: 'A line', index: 2 }}
						index={2}
						currentLineIndex={index}
						onPress={() => {}}
					/>
				</View>
			)
		}
		await render(
			<ThemeProvider>
				<Line />
			</ThemeProvider>,
		)
		const highlight = await waitFor(() => {
			const view = labelWithText('A line')?.parent as ViewRef | undefined
			expect(view).toBeTruthy()
			return view!
		})
		const line = highlight.parent!
		expect(line.opacity).toBeCloseTo(0.6, 2)
		expect(line.scale.x).toBeCloseTo(1, 2)
		expect(highlight.cornerRadius).toBeCloseTo(8, 1)

		current!.animateTo(2, transitions.spring)
		await waitFor(() => {
			expect(line.opacity).toBeCloseTo(1, 2)
			expect(line.scale.x).toBeCloseTo(1.05, 2)
			expect(line.translation.y).toBeCloseTo(-4, 1)
			expect(highlight.cornerRadius).toBeCloseTo(12, 1)
		})

		current!.set(4)
		expect(line.opacity).toBeCloseTo(0.4, 2)
		expect(line.scale.x).toBeCloseTo(1, 2)
	})
})
