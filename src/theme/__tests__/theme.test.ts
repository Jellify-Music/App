import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'bun:test'
import { COLOR_PRESETS, DISPLAY_MODES, PRESET_PALETTES } from '../../configs/styling/themes'
import { getJellifyNavTheme } from '../../components/theme'
import { alloFace, figtreeFace, getFigtreeFont, getFont } from '../../configs/styling/fonts'
import { resolveFigtreeFamily } from '../../screens/material-top-tabs/fonts'
import {
	DEFAULT_THEME_NAME,
	resolveThemeName,
	themeCSSVariables,
	themeKeys,
	themes,
	uniwindThemes,
	withInteractionStates,
} from '../resolve'
import { fontSizeTokens, radiusTokens, sizeTokens, spaceTokens } from '../tokens'

describe('theme resolution', () => {
	it('has 15 themes with the palette values and interaction keys', () => {
		expect(Object.keys(themes)).toHaveLength(15)
		for (const preset of COLOR_PRESETS) {
			for (const mode of DISPLAY_MODES) {
				expect(themes[`${preset}_${mode}`]).toEqual(
					withInteractionStates(PRESET_PALETTES[preset][mode]),
				)
			}
		}
		expect(themes.haze_dark.primary).toBe('#887BFF')
		expect(themes.haze_light['border-color-hover']).toBe('#4b0fd6ff')
		expect(themes.ocean_oled.albumButtonText).toBe('rgba(79, 193, 246)')
	})

	it('maps each theme to Uniwind CSS variables, with light and dark following haze', () => {
		expect(themeCSSVariables(themes.ocean_oled)['--color-primary']).toBe('#4FC3F7')
		expect(Object.keys(themeCSSVariables(themes.haze_dark))).toHaveLength(themeKeys.length)
		expect(Object.keys(uniwindThemes)).toHaveLength(17)
		expect(uniwindThemes.light).toBe(themes.haze_light)
		expect(uniwindThemes.dark).toBe(themes.haze_dark)
	})

	it('keeps the preset and mode order', () => {
		expect(COLOR_PRESETS).toEqual(['haze', 'ocean', 'forest', 'sunset', 'peanut'])
		expect(DISPLAY_MODES).toEqual(['light', 'dark', 'oled'])
	})

	it('resolves system to dark or light only', () => {
		expect(resolveThemeName('system', 'haze', 'dark')).toBe('haze_dark')
		expect(resolveThemeName('system', 'ocean', 'light')).toBe('ocean_light')
		expect(resolveThemeName('system', 'forest', null)).toBe('forest_light')
		expect(resolveThemeName('oled', 'sunset', 'light')).toBe('sunset_oled')
		expect(resolveThemeName('light', 'peanut', 'dark')).toBe('peanut_light')
	})
})

describe('tokens', () => {
	it('matches @tamagui/config v5 values', () => {
		expect(sizeTokens['3']).toBe(36)
		expect(sizeTokens['4']).toBe(44)
		expect(radiusTokens['2']).toBe(5)
		expect(spaceTokens['1-5']).toBe(4)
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

describe('global.css', () => {
	const css = readFileSync(`${import.meta.dir}/../../global.css`, 'utf8')

	it('declares every theme key with the default theme as its value', () => {
		for (const [key, value] of Object.entries(themes[DEFAULT_THEME_NAME])) {
			expect(css).toContain(`--color-${key}: ${value};`)
		}
		expect(css).not.toContain('@variant')
	})

	it('generates text, bg and border classes for every theme key', () => {
		const inline = css.match(/@source inline\("\{text,bg,border\}-\{([^}]*)\}"\);/)?.[1]
		expect(inline?.split(',').sort()).toEqual([...themeKeys].sort())
	})

	it('exposes the Tamagui token scales', () => {
		expect(css).toContain('--spacing-size-3: 36px;')
		expect(css).toContain('--spacing-size-4: 44px;')
		expect(css).toContain('--radius-2: 5px;')
		expect(css).toContain('--spacing-1-5: 4px;')
		expect(css).toContain('--text-8: 34px;')
	})
})
