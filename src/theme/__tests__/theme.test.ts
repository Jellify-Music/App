import { describe, expect, it } from 'bun:test'
import { COLOR_PRESETS, DISPLAY_MODES, PRESET_PALETTES } from '../../configs/styling/themes'
import { getJellifyNavTheme } from '../../components/theme'
import { alloFace, figtreeFace } from '../../configs/styling/fonts'
import { getFigtreeFont, getFont } from '../fonts'
import { resolveFigtreeFamily } from '../../screens/material-top-tabs/fonts'
import dorisha, { interactionStates } from '../../dorisha'
import { themes } from '../resolve'
import { fontSizeTokens } from '../tokens'

describe('theme resolution', () => {
	it('has 15 themes with the palette values and interaction keys', () => {
		expect(Object.keys(themes)).toHaveLength(18)
		for (const preset of COLOR_PRESETS) {
			for (const mode of DISPLAY_MODES) {
				const palette = PRESET_PALETTES[preset][mode]
				expect(themes[`${preset}_${mode}`]).toEqual({
					...palette,
					...interactionStates(palette),
				})
			}
		}
		expect(themes.haze_dark.primary).toBe('#887BFF')
		expect(themes.haze_light.backgroundFocus).toBe(PRESET_PALETTES.haze.light.background75)
		expect(themes.ocean_oled.albumButtonText).toBe('rgba(79, 193, 246)')
	})

	it('derives dark shadow colours in every mode', () => {
		expect(themes.haze_dark.shadowColor).toBe(0x19181cbf)
		expect(themes.haze_oled.shadowColorSoft).toBe(0x00000040)
		// Light mode shadows take the dark text colour, not the light background
		expect(themes.haze_light.shadowColor).toBe(0x0c0622bf)
		expect(themes.ocean_light.shadowColorSoft).toBe(0x01579b40)
	})

	it('keeps the preset and mode order', () => {
		expect(COLOR_PRESETS).toEqual(['haze', 'ocean', 'forest', 'sunset', 'peanut', 'cyberpunk'])
		expect(DISPLAY_MODES).toEqual(['light', 'dark', 'oled'])
	})

	it('resolves system to dark or light only', () => {
		expect(dorisha.resolveThemeName('system', 'haze', 'dark')).toBe('haze_dark')
		expect(dorisha.resolveThemeName('system', 'ocean', 'light')).toBe('ocean_light')
		expect(dorisha.resolveThemeName('system', 'forest', null)).toBe('forest_light')
		expect(dorisha.resolveThemeName('oled', 'sunset', 'light')).toBe('sunset_oled')
		expect(dorisha.resolveThemeName('light', 'peanut', 'dark')).toBe('peanut_light')
	})
})

describe('tokens', () => {
	it('matches @tamagui/config v5 values', () => {
		expect(fontSizeTokens['8']).toBe(34)
	})
})

describe('fonts', () => {
	it('maps weight tokens to Figtree faces', () => {
		expect(getFigtreeFont('4')).toBe(getFigtreeFont(300))
		expect(getFigtreeFont('6')).toBe(getFigtreeFont(600))
		expect(getFigtreeFont('8')).toBe(getFigtreeFont(900))
		expect(getFigtreeFont('6')).not.toBe(getFigtreeFont('4'))
		expect(getFigtreeFont(undefined)).toBe(getFigtreeFont(300))
		expect(getFigtreeFont(300, true)).not.toBe(getFigtreeFont(300))
	})

	it('maps weight tokens to the same Allo faces as Figtree', () => {
		expect(getFont('allo', '4')).toBe(alloFace[300].normal)
		expect(getFont('allo', '6', true)).toBe(alloFace[600].italic)
		expect(getFont('allo', undefined)).toBe(alloFace[300].normal)
		expect(getFont('figtree', '6')).toBe(figtreeFace[600].normal)
		expect(getFont('allo', '6')).not.toBe(getFont('figtree', '6'))
	})

	it('keeps the requested weight when Bold Text is on, as React Native does for custom fonts', async () => {
		const { getFont: getDorishaFont } = await import('dorisha/fonts')
		expect(getDorishaFont('figtree', 300, false, true)).toBe(figtreeFace[300].normal)
		expect(getDorishaFont('allo', 600, true, true)).toBe(alloFace[600].italic)
	})

	it('resolves Figtree PostScript names to the selected family', () => {
		expect(resolveFigtreeFamily('Figtree-Bold', 'allo')).toBe(alloFace[600].normal)
		expect(resolveFigtreeFamily('Figtree-BoldItalic', 'figtree')).toBe(figtreeFace[600].italic)
		expect(resolveFigtreeFamily('Helvetica', 'allo')).toBeUndefined()
	})
})

describe('navigation theme', () => {
	it('derives colours from the palette', () => {
		const dark = getJellifyNavTheme('haze', 'oled')
		expect(dark.dark).toBe(true)
		expect(dark.colors.background).toBe('#000000')
		expect(dark.colors.text).toBe('rgb(229, 229, 231)')
		const light = getJellifyNavTheme('ocean', 'light')
		expect(light.dark).toBe(false)
		expect(light.colors.primary).toBe('#0288D1')
		expect(light.colors.notification).toBe('rgb(255, 59, 48)')
		expect(light.fonts.bold.fontFamily).toBe('Figtree-Bold')
	})
})

describe('dorisha', () => {
	it("lays text out with Allo's own metrics, the default font", async () => {
		const { getActiveFontMetrics } = await import('dorisha/fonts')
		expect(getActiveFontMetrics()).toBe(dorisha.fonts.families.allo.metrics)
		expect(dorisha.fonts.families.allo.metrics.ascent).toBeCloseTo(0.96875, 6)
		expect(dorisha.fonts.families.figtree.metrics).toMatchObject({
			ascent: 0.95,
			lineHeight: 1.2,
		})
	})
})
