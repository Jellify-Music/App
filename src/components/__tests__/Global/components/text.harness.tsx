import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { TextInput, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import JText from '../../../Global/components/text'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { getFigtreeFont } from '../../../../configs/styling/fonts'
import { fontSizeTokens, type FontSizeToken } from '../../../../theme/tokens'

type Measurable = { getFrame(): { width: number; height: number } }
type UpstreamPixels = { font: number; width: number }

const UPSTREAM_PIXELS: Record<string, Partial<Record<FontSizeToken, UpstreamPixels>>> = {
	'android@2.625': {
		'1': { font: 32, width: 238 },
		'2': { font: 37, width: 275 },
		'3': { font: 42, width: 313 },
		'4': { font: 48, width: 357 },
		'5': { font: 53, width: 394 },
		'7': { font: 74, width: 550 },
		'8': { font: 90, width: 668 },
	},
}

const SAMPLE = 'Recently Played'
const scale = getDisplayScaleSync()
const upstream = UPSTREAM_PIXELS[`${Platform.OS}@${scale}`]
const font = getFigtreeFont('6')

async function widthOf(element: (ref: (node: Measurable | null) => void) => ReactNode) {
	let view: Measurable | null = null
	await render(
		<ThemeProvider>
			<View layout={{ flexDirection: 'row', alignItems: 'flex-start' }}>
				{element((node) => {
					view = node
				})}
			</View>
		</ThemeProvider>,
	)
	await waitFor(() => expect(view!.getFrame().width).toBeGreaterThan(0))
	return Math.round(view!.getFrame().width * scale)
}

if (Platform.OS === 'android') {
	describe('Text font size on Android', () => {
		it('has upstream pixel sizes for this device', () => {
			expect(upstream).toBeDefined()
		})

		for (const [token, pixels] of Object.entries(upstream ?? {})) {
			const size = fontSizeTokens[token as FontSizeToken]

			it(`draws JText size ${size} at upstream's ${pixels.font} px`, async () => {
				const width = await widthOf((ref) => (
					<JText ref={ref} fontSize={token as FontSizeToken} fontWeight='6'>
						{SAMPLE}
					</JText>
				))
				expect(width).toBe(pixels.width)
			})

			it(`draws TextInput size ${size} at upstream's ${pixels.font} px`, async () => {
				const width = await widthOf((ref) => (
					<TextInput ref={ref} font={font} fontSize={size} defaultValue={SAMPLE} />
				))
				expect(width).toBe(pixels.width)
			})
		}
	})
}
