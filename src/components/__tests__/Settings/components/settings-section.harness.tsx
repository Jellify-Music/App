import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { View, type ViewRef } from 'nitro-ui-renderer'
import SettingsSection from '../../../Settings/components/settings-section'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { spaceTokens } from '../../../../theme/tokens'
import { displayScale } from '../../../../__tests__/support/row-height'
import {
	propsOfType,
	recordPresses,
	stopRecordingPresses,
} from '../../../../__tests__/support/press'

const SEPARATOR = 1

async function frames() {
	let section: ViewRef | null = null
	let content: ViewRef | null = null
	await render(
		<ThemeProvider>
			<View
				ref={(node) => {
					section = node
				}}
				layout={{ width: 402 }}>
				<SettingsSection title='Privacy' icon='shield-account' collapsible={false}>
					<View
						ref={(node) => {
							content = node
						}}
						layout={{ height: 44 }}
					/>
				</SettingsSection>
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(section!.getFrameInWindow().height).toBeGreaterThan(0))
	return { section: section!.getFrameInWindow(), content: content!.getFrameInWindow() }
}

describe('SettingsSection', () => {
	afterEach(async () => {
		stopRecordingPresses()
		await cleanup()
	})

	it("ends the card where upstream's Card ends, one separator short of its padded content", async () => {
		const { section, content } = await frames()
		const below = section.y + section.height - (content.y + content.height)
		const upstream = spaceTokens['3'] - SEPARATOR + spaceTokens['1'] + spaceTokens['2']
		expect(Math.abs(below - upstream) * displayScale).toBeLessThanOrEqual(1)
	})

	it("draws the separator half a point up, as upstream's Tamagui Separator (y: -0.5)", async () => {
		recordPresses()
		await frames()
		const separator = propsOfType(View).find(
			(props) =>
				props.className === 'bg-borderColor' &&
				(props.layout as { height?: number })?.height === SEPARATOR,
		)
		expect(separator?.style).toEqual({ translateY: -0.5 })
	})
})
