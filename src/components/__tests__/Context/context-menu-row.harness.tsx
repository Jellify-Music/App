import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../theme/ThemeProvider'
import JText from '../../Global/components/text'
import ContextMenuRow from '../../Context/components'

type Measurable = { getFrame(): { width: number; height: number } }

const LABELS = ['Add to Playlist', 'Remove from Playlist', 'Go to Album', 'View Instant Mix']

function Row({ label, labelRef }: { label: string; labelRef?: (node: Measurable | null) => void }) {
	return (
		<ScrollView layout={{ flex: 0 }} isNestedScrollingEnabled>
			<ScrollViewContent>
				<ContextMenuRow
					imageProp={{ iconName: 'plus-circle-outline' }}
					label={label}
					labelRef={labelRef}
				/>
			</ScrollViewContent>
		</ScrollView>
	)
}

describe('ContextMenuRow', () => {
	for (const label of LABELS) {
		it(`gives '${label}' a frame that fits its text on one line`, async () => {
			let row: Measurable | null = null
			let probe: Measurable | null = null
			let single: Measurable | null = null
			const result = await render(
				<ThemeProvider>
					<Row
						label={label}
						labelRef={(node) => {
							row = node
						}}
					/>
				</ThemeProvider>,
			)
			await waitFor(() => expect(row!.getFrame().width).toBeGreaterThan(0))
			const { width, height } = row!.getFrame()
			await result.rerender(
				<ThemeProvider>
					<Row label={label} />
					<View layout={{ width }}>
						<JText
							fontSize='3'
							fontWeight='6'
							numberOfLines={2}
							ref={(node) => {
								probe = node
							}}>
							{label}
						</JText>
					</View>
					<View layout={{ flexDirection: 'row', width: 100000 }}>
						<JText
							fontSize='3'
							fontWeight='6'
							numberOfLines={2}
							ref={(node) => {
								single = node
							}}>
							{label}
						</JText>
					</View>
				</ThemeProvider>,
			)
			await waitFor(() => expect(single!.getFrame().height).toBeGreaterThan(0))
			expect(single!.getFrame().height).toBeCloseTo(height, 0)
			expect(probe!.getFrame().height).toBeCloseTo(single!.getFrame().height, 0)
		})
	}
})
