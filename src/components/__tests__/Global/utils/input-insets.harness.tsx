import { getDisplayScaleSync } from 'app-deviceinfo'
import { getTextInsets } from 'app-viewinsets'
import { Platform } from 'nitro-ui-core'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { TextInput } from 'nitro-ui-renderer'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { spaceTokens } from '../../../../theme/tokens'
import Input from '../../../Global/utils/Input'

const scale = getDisplayScaleSync()

/** React Native's text inset: unrounded border plus padding, floored to pixels on Android. */
function upstreamInset(points: number) {
	return Platform.OS === 'android' ? Math.floor(points * scale) : points * scale
}

async function expectInsets(testID: string, horizontal: number, vertical: number) {
	const left = upstreamInset(horizontal)
	const top = upstreamInset(vertical)
	await waitFor(() => {
		const insets = getTextInsets(testID)
		expect(insets).toHaveLength(4)
		expect(insets[0]).toBeCloseTo(left, 3)
		expect(insets[1]).toBeCloseTo(top, 3)
		expect(insets[2]).toBeCloseTo(left, 3)
		expect(insets[3]).toBeCloseTo(top, 3)
	})
}

describe('Bordered text input insets', () => {
	it("starts the Input's text where upstream does", async () => {
		await render(
			<ThemeProvider>
				<Input testID='insets-input' placeholder='Server' />
			</ThemeProvider>,
		)
		await expectInsets('insets-input', 1 + spaceTokens['4'], 1 + spaceTokens['2'])
	})

	if (Platform.OS === 'android') {
		it('rounds fractional border and padding like upstream', async () => {
			await render(
				<TextInput
					testID='insets-fractional'
					defaultValue='Jellyfin'
					fontSize={16}
					layout={{ borderWidth: 1.2, paddingHorizontal: 18.3, paddingVertical: 7.4 }}
				/>,
			)
			await expectInsets('insets-fractional', 1.2 + 18.3, 1.2 + 7.4)
		})
	}
})
