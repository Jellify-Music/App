import { beforeEach, describe, expect, it, mock } from 'bun:test'
import type { ReactElement } from 'react'
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client'

const settings = { hideItemIndicators: false }

mock.module('../../../../../stores/settings/app', () => ({
	useAppSettingsStore: () => settings,
	useFontFamily: () => 'allo',
}))
mock.module('../../../../../theme/ThemeProvider', () => ({
	useTheme: () => ({ primary: '#887BFF' }),
}))

const { default: ItemCardFooter } = await import('../../../../Global/components/Card/footer')
const { sizeTokens } = await import('../../../../../theme/tokens')

type Layout = Record<string, number | string>
type Node = ReactElement<{
	testID?: string
	layout: Layout
	isUserInteractionEnabled?: boolean
	style?: { rotate?: number }
	size?: number
	children?: Node[]
}>

const footerOf = (size: '8' | '10' | '12', type: BaseItemKind) =>
	ItemCardFooter({ size, type }) as Node | null

beforeEach(() => {
	settings.hideItemIndicators = false
})

describe('ItemCardFooter', () => {
	for (const size of ['8', '10', '12'] as const) {
		for (const [type, name] of [
			[BaseItemKind.MusicAlbum, 'disc'],
			[BaseItemKind.Playlist, 'cassette'],
		] as const) {
			it(`keeps the ${name} indicator proportional and inside the corner at card size ${size}`, () => {
				const footer = footerOf(size, type)!
				const [background, glyph] = footer.props.children!
				const cardSize = sizeTokens[size]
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
				expect(background!.props.style!.rotate).toBe(45)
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

	for (const type of [BaseItemKind.Audio, BaseItemKind.MusicArtist]) {
		it(`does not show an indicator for ${type}`, () => {
			expect(footerOf('8', type)).toBeNull()
		})
	}

	for (const type of [BaseItemKind.MusicAlbum, BaseItemKind.Playlist]) {
		it(`respects the hide-indicators setting for ${type}`, () => {
			settings.hideItemIndicators = true
			expect(footerOf('8', type)).toBeNull()
		})
	}
})
