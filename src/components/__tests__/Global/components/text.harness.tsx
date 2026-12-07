import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { TextInput, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import JText from '../../../Global/components/text'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { getFigtreeFont } from '../../../../configs/styling/fonts'
import {
	fontSizeTokens,
	sizableParagraphMetrics,
	sizableTextMetrics,
	type FontSizeToken,
} from '../../../../theme/tokens'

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

async function frameOf(element: (ref: (node: Measurable | null) => void) => ReactNode) {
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
	const frame = view!.getFrame()
	return { width: Math.round(frame.width * scale), height: Math.round(frame.height * scale) }
}

async function widthOf(element: (ref: (node: Measurable | null) => void) => ReactNode) {
	return (await frameOf(element)).width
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

const UPSTREAM_IOS_PIXELS: Record<
	string,
	{ chipLabels: Record<string, number>; kernedFavorite: number; line: number; twoLines: number }
> = {
	'ios@3': {
		chipLabels: { Favorite: 161, 'Add to Playlist': 282, 'Play Later': 194, 'Play Next': 188 },
		kernedFavorite: 159,
		line: 67,
		twoLines: 133,
	},
}

if (Platform.OS === 'ios') {
	const ios = UPSTREAM_IOS_PIXELS[`${Platform.OS}@${scale}`]

	describe('Text metrics on iOS', () => {
		it('has upstream pixel sizes for this device', () => {
			expect(ios).toBeDefined()
		})

		for (const [label, width] of Object.entries(ios?.chipLabels ?? {})) {
			it(`sets "${label}" without kerning, ${width} px wide like upstream`, async () => {
				const measured = await widthOf((ref) => (
					<JText ref={ref} fontSize='2' fontWeight='6'>
						{label}
					</JText>
				))
				expect(measured).toBe(width)
			})
		}

		it('keeps kerning when letterSpacing is undefined, like the toast text', async () => {
			const measured = await widthOf((ref) => (
				<JText ref={ref} fontSize='2' fontWeight='6' letterSpacing={undefined}>
					Favorite
				</JText>
			))
			expect(measured).toBe(ios!.kernedFavorite)
		})

		it("lays a 16 pt SizableText line out in upstream's pixels", async () => {
			const { height } = await frameOf((ref) => (
				<JText ref={ref} fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
					Theme
				</JText>
			))
			expect(height).toBe(ios!.line)
		})

		it("lays a wrapped 14 pt paragraph out in upstream's pixels", async () => {
			const { height } = await frameOf((ref) => (
				<View ref={ref} layout={{ width: 60 }}>
					<JText fontSize='2' fontWeight='6' {...sizableParagraphMetrics('2')}>
						Match Device
					</JText>
				</View>
			))
			expect(height).toBe(ios!.twoLines)
		})
	})
}
