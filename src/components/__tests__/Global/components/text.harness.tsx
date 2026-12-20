import { getDisplayScaleSync } from 'app-deviceinfo'
import { Platform } from 'nitro-ui-core'
import { afterEach, beforeEach, describe, expect, it, render, waitFor } from 'nitro-ui-harness'
import { TextInput, View } from 'nitro-ui-renderer'
import type { ReactNode } from 'react'
import Icon from '../../../Global/components/icon'
import JText from '../../../Global/components/text'
import { ThemeProvider } from '../../../../theme/ThemeProvider'
import { getFigtreeFont } from '../../../../theme/fonts'
import { useAppSettingsStore } from '../../../../stores/settings/app'
import {
	bodyLineHeights,
	fontSizeTokens,
	lineBoxMetrics,
	sizableParagraphMetrics,
	sizableTextMetrics,
	type FontSizeToken,
} from '../../../../theme/tokens'

type Measurable = { getFrame(): { x: number; y: number; width: number; height: number } }
/** `width`: a TextInput frame; `label`: the same string as a Text (uiautomator bounds of upstream's "Recently Played" header: 393 at size 20). */
type UpstreamPixels = { font: number; width: number; label: number }

const UPSTREAM_PIXELS: Record<string, Partial<Record<FontSizeToken, UpstreamPixels>>> = {
	'android@2.625': {
		'1': { font: 32, width: 238, label: 237 },
		'2': { font: 37, width: 275, label: 274 },
		'3': { font: 42, width: 313, label: 312 },
		'4': { font: 48, width: 357, label: 356 },
		'5': { font: 53, width: 394, label: 393 },
		'7': { font: 74, width: 550, label: 549 },
		'8': { font: 90, width: 668, label: 667 },
	},
}

const UPSTREAM_ICON_BOX: Record<string, number> = { 'android@2.625': 74 }

const UPSTREAM_EMPTY_LINE: Record<string, number> = { 'android@2.625': 43 }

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
	return {
		x: Math.round(frame.x * scale),
		y: Math.round(frame.y * scale),
		width: Math.round(frame.width * scale),
		height: Math.round(frame.height * scale),
	}
}

async function widthOf(element: (ref: (node: Measurable | null) => void) => ReactNode) {
	return (await frameOf(element)).width
}

if (Platform.OS === 'android') {
	describe('Text font size on Android', () => {
		beforeEach(() => {
			useAppSettingsStore.getState().setFontFamily('figtree')
		})

		afterEach(() => {
			useAppSettingsStore.getState().setFontFamily('allo')
		})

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
				expect(width).toBe(pixels.label)
			})

			it(`draws TextInput size ${size} at upstream's ${pixels.font} px`, async () => {
				const width = await widthOf((ref) => (
					<TextInput ref={ref} font={font} fontSize={size} defaultValue={SAMPLE} />
				))
				expect(width).toBe(pixels.width)
			})
		}

		it('sizes a glyph box a whole number of pixels wide, like upstream, with no slack', async () => {
			const width = UPSTREAM_ICON_BOX[`${Platform.OS}@${scale}`]
			expect(width).toBeDefined()
			expect(await widthOf((ref) => <Icon ref={ref} name='heart' size='7' />)).toBe(width)
		})

		const HOME_HEADINGS: Record<string, number> = {
			'Recent Artists': 416,
			'Play it again': 352,
			'Your Playlists': 386,
			'Most Played': 355,
		}

		for (const [heading, expected] of Object.entries(HOME_HEADINGS)) {
			it(`draws the Home heading ${heading} at upstream's ${expected} px`, async () => {
				const width = await widthOf((ref) => (
					<JText ref={ref} fontSize='6' fontWeight='6'>
						{heading}
					</JText>
				))
				expect(width).toBe(expected)
			})
		}

		const CHIP_LABELS: Record<string, number> = {
			Favorite: 140,
			'Add to Playlist': 247,
			'Play Later': 170,
			'Play Next': 164,
		}

		for (const [label, expected] of Object.entries(CHIP_LABELS)) {
			it(`draws the Gestures chip label ${label} at upstream's ${expected} px`, async () => {
				const width = await widthOf((ref) => (
					<JText ref={ref} fontSize='2' fontWeight='6'>
						{label}
					</JText>
				))
				expect(width).toBe(expected)
			})
		}

		it('draws the default Allo typeface wider than upstream, which only has Figtree (#691)', async () => {
			useAppSettingsStore.getState().setFontFamily('allo')
			const width = await widthOf((ref) => (
				<JText ref={ref} fontSize='1' fontWeight='6'>
					{SAMPLE}
				</JText>
			))
			expect(width).toBeGreaterThan(upstream!['1']!.width)
		})

		it("lays empty text out one natural line tall without a line box, like React Native's", async () => {
			const { height } = await frameOf((ref) => (
				<View ref={ref} layout={{ width: 60 }}>
					<JText fontSize='2' {...sizableTextMetrics('2')}>
						{''}
					</JText>
				</View>
			))
			expect(height).toBe(UPSTREAM_EMPTY_LINE[`${Platform.OS}@${scale}`])
		})
	})
}

const UPSTREAM_IOS_PIXELS: Record<
	string,
	{
		chipLabels: Record<string, number>
		kernedFavorite: number
		line: number
		twoLines: number
		headings: [number, number, number][]
		titleLine: number
	}
> = {
	'ios@3': {
		chipLabels: { Favorite: 161, 'Add to Playlist': 282, 'Play Later': 194, 'Play Next': 188 },
		kernedFavorite: 159,
		line: 67,
		twoLines: 133,
		headings: [
			[28, 34, 103],
			[22, 26, 79],
			[24, 29, 88],
		],
		titleLine: 82,
	},
}

if (Platform.OS === 'ios') {
	const ios = UPSTREAM_IOS_PIXELS[`${Platform.OS}@${scale}`]

	describe('Text metrics on iOS', () => {
		// Upstream's pixels are Figtree's; the app's default family is Allo.
		beforeEach(() => {
			useAppSettingsStore.getState().setFontFamily('figtree')
		})

		afterEach(() => {
			useAppSettingsStore.getState().setFontFamily('allo')
		})

		it('has upstream pixel sizes for this device', () => {
			expect(ios).toBeDefined()
		})

		it('lays empty text out one line tall, like React Native', async () => {
			const lineOf = (text: string) =>
				frameOf((ref) => (
					<View ref={ref} layout={{ width: 60 }}>
						<JText fontSize='2' {...sizableTextMetrics('2')}>
							{text}
						</JText>
					</View>
				))
			expect((await lineOf('')).height).toBe((await lineOf('I')).height)
		})

		it('keeps the empty line height of each font size when text is emptied and set again', async () => {
			const heightOf = async (size: '1' | '2' | '4', text: string) =>
				(
					await frameOf((ref) => (
						<View ref={ref} layout={{ width: 60 }}>
							<JText fontSize={size}>{text}</JText>
						</View>
					))
				).height
			const empties = new Set<number>()
			for (const size of ['1', '2', '4'] as const) {
				const line = await heightOf(size, 'I')
				empties.add(line)
				expect(await heightOf(size, '')).toBe(line)
				expect(await heightOf(size, 'Word')).toBe(line)
				expect(await heightOf(size, '')).toBe(line)
			}
			expect(empties.size).toBeGreaterThan(1)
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

		for (const [fontSize, lineBox, pixels] of ios?.headings ?? []) {
			it(`lays a ${fontSize} pt heading in a ${lineBox} pt line out in upstream's ${pixels} px`, async () => {
				const { height } = await frameOf((ref) => (
					<JText ref={ref} fontSize={fontSize} {...lineBoxMetrics(fontSize, lineBox)}>
						Welcome!
					</JText>
				))
				expect(height).toBe(pixels)
			})
		}

		it("lays a 24 pt title in its 27 pt line out in upstream's pixels", async () => {
			const { height } = await frameOf((ref) => (
				<JText
					ref={ref}
					fontSize='6'
					fontWeight='6'
					{...sizableTextMetrics('6', undefined, bodyLineHeights['6'])}>
					Select Genres
				</JText>
			))
			expect(height).toBe(ios!.titleLine)
		})
	})
}

describe('Text width', () => {
	const box = 200
	const columnOf = (text: string) =>
		frameOf((ref) => (
			<View layout={{ width: box, alignItems: 'center' }}>
				<JText ref={ref} fontSize='2' textAlign='center'>
					{text}
				</JText>
			</View>
		))

	it('gives wrapped text the full width it was offered, like React Native', async () => {
		const { width } = await columnOf('No results found for "zzz". Try a different search term.')
		expect(Math.abs(width - Math.round(box * scale))).toBeLessThanOrEqual(1)
	})

	it('keeps a single line its own width', async () => {
		const { width } = await columnOf('No Results')
		expect(width).toBeLessThan(Math.round(box * scale))
	})
})

describe('Text layout rounding', () => {
	it("floors a text node's offset onto the pixel grid, like Yoga", async () => {
		const placed = (offset: number) =>
			frameOf((ref) => (
				<JText
					ref={ref}
					fontSize='2'
					layout={{
						marginTop: (offset + 0.5) / scale,
						marginLeft: (offset + 0.5) / scale,
					}}>
					Text
				</JText>
			))
		for (const offset of [3, 4, 7]) {
			const frame = await placed(offset)
			expect(frame.x).toBe(offset)
			expect(frame.y).toBe(offset)
		}
	})
})
