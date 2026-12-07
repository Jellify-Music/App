import { afterEach, cleanup, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { Platform } from 'nitro-ui-core'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View, type ViewRef } from 'nitro-ui-renderer'
import SettingsNavRow from '../../../Settings/components/settings-nav-row'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { spaceTokens } from '../../../../theme/tokens'
import { device, displayScale } from '../../../../__tests__/support/row-height'

const UPSTREAM_ROW_PIXELS: Record<string, number> = {
	'ios@3': 193,
}

async function rowFrame() {
	let view: ViewRef | null = null
	await render(
		<ThemeProvider>
			<NavigationContainer>
				<View
					ref={(node) => {
						view = node
					}}
					layout={{ width: 402 }}>
					<SettingsNavRow title='Appearance' icon='palette' route='Appearance' />
				</View>
			</NavigationContainer>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().height).toBeGreaterThan(0))
	return view!.getFrame()
}

describe('SettingsNavRow', () => {
	afterEach(async () => {
		await cleanup()
	})

	if (Platform.OS === 'ios') {
		it("is as many pixels tall as upstream's settings row", async () => {
			expect(UPSTREAM_ROW_PIXELS[device]).toBeDefined()
			const frame = await rowFrame()
			const row = frame.height - 2 * spaceTokens['1-5']
			expect(Math.round(row * displayScale)).toBe(UPSTREAM_ROW_PIXELS[device]!)
		})
	}
})
