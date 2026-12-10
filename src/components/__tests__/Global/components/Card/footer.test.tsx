import { afterAll, beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'
import type { CardSize } from '../../../../Global/components/Card/types'

const settings = { hideItemIndicators: false }

mock.module('../../../../../stores/settings/app', () => ({
	useAppSettingsStore: () => settings,
	useFontFamily: () => 'allo',
}))
mock.module('../../../../../theme/ThemeProvider', () => ({
	useTheme: () => ({ primary: '#887BFF' }),
}))

const { default: ItemCardFooter } = await import('../../../../Global/components/Card/footer')
const glass = await import('nitro-ui-glass')
const { View } = await import('unistyles')
const { themed } = await import('../../../../../theme/styles')

type Layout = Record<string, number | string>
type Inline = { rotate?: number; boxShadow?: unknown }

const inline = (style: unknown) =>
	[style]
		.flat()
		.find((part): part is Inline => !!part && typeof part === 'object' && 'rotate' in part)

type Node = ReactElement<{
	testID?: string
	layout: Layout
	isUserInteractionEnabled?: boolean
	style?: unknown
	effect?: string
	interactive?: boolean
	tintColor?: number
	size?: number
	children?: Node[]
}>

const setLiquidGlassSupported = (isLiquidGlassSupported: boolean) =>
	mock.module('nitro-ui-glass', () => ({ ...glass, isLiquidGlassSupported }))

const footerOf = (size: CardSize, type: BaseItemKind) =>
	ItemCardFooter({ size, type }) as Node | null

beforeEach(() => {
	settings.hideItemIndicators = false
	setLiquidGlassSupported(false)
})

afterAll(() => setLiquidGlassSupported(false))

describe('ItemCardFooter', () => {
	for (const size of [84, 104, 144] as const) {
		for (const [type, name] of [
			[BaseItemKind.MusicAlbum, 'disc'],
			[BaseItemKind.Playlist, 'cassette'],
		] as const) {
			it(`keeps the ${name} indicator proportional and inside the corner at card size ${size}`, () => {
				const footer = footerOf(size, type)!
				const [background, glyph] = footer.props.children!
				const cardSize = size
				const cornerSize = cardSize * 0.45
				const fontSize = glyph!.props.size!
				const icon = glyph!.props.layout as Record<
					'right' | 'bottom' | 'width' | 'height',
					number
				>

				expect(footer.props.testID).toBe('card-footer')
				expect(footer.props.isUserInteractionEnabled).toBe(false)
				expect(footer.props.layout).toEqual({
					position: 'absolute',
					bottom: 0,
					right: 0,
					width: cornerSize,
					height: cornerSize,
				})

				expect(background!.props.testID).toBe('card-footer-background')
				expect(inline(background!.props.style)!.rotate).toBe(45)
				const side = background!.props.layout.width as number
				expect(side / Math.SQRT2).toBeCloseTo(cornerSize)
				expect(background!.props.layout.height).toBe(side)
				expect(background!.props.layout.bottom).toBe(-side / 2)
				expect(background!.props.layout.right).toBe(-side / 2)

				expect(glyph!.props.testID).toBe(`card-footer-${name}`)
				expect(fontSize / cardSize).toBeCloseTo(0.18)
				expect(icon.width).toBe(fontSize)
				expect(icon.height).toBe(fontSize)
				expect(icon.bottom).toBe(icon.right)
				expect(icon.right).toBeCloseTo(cornerSize / 10)
				expect(cornerSize ** 2 / 2 / cardSize ** 2).toBeCloseTo(0.10125)
				expect(2 * (icon.right + fontSize / 2)).toBeLessThan(cornerSize)
				expect(icon.right + icon.width + icon.bottom + icon.height).toBeCloseTo(cornerSize)
			})
		}
	}

	it('draws the solid primary corner with its shadow where Liquid Glass is unsupported', () => {
		const [background] = footerOf(84, BaseItemKind.MusicAlbum)!.props.children!

		expect(background!.type).toBe(View)
		const [fill] = background!.props.style as unknown[]
		expect(fill).toEqual(themed.background('primary'))
		expect(inline(background!.props.style)!.boxShadow).toBeDefined()
	})

	it('draws a purple-tinted, non-interactive glass corner without a shadow on Liquid Glass', () => {
		setLiquidGlassSupported(true)
		const [background, glyph] = footerOf(84, BaseItemKind.Playlist)!.props.children!

		expect(background!.type).toBe(glass.LiquidGlassView)
		expect(background!.props.testID).toBe('card-footer-background')
		expect(background!.props.effect).toBe('regular')
		expect(background!.props.interactive).toBe(false)
		expect(background!.props.tintColor).toBe(0x887bffcc)
		expect(background!.props.style).toEqual({ rotate: 45 })
		expect(glyph!.props.testID).toBe('card-footer-cassette')
	})

	for (const type of [BaseItemKind.Audio, BaseItemKind.MusicArtist]) {
		it(`does not show an indicator for ${type}`, () => {
			expect(footerOf(84, type)).toBeNull()
		})
	}

	for (const type of [BaseItemKind.MusicAlbum, BaseItemKind.Playlist]) {
		it(`respects the hide-indicators setting for ${type}`, () => {
			settings.hideItemIndicators = true
			expect(footerOf(84, type)).toBeNull()
		})
	}
})
