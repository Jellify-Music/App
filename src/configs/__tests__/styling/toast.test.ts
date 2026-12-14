import { describe, expect, it, mock } from 'bun:test'
import type { DorishaToastsOptions } from 'nitro-ui-toasts/dorisha'

const registerToastIconFont = mock()
const unsubscribe = mock()
const dorishaToasts = mock((_dorisha: unknown, _options: unknown) => unsubscribe)

mock.module('nitro-ui-toasts', () => ({ registerToastIconFont }))
mock.module('nitro-ui-toasts/dorisha', () => ({ dorishaToasts }))

const { default: configureJellifyToasts } = await import('../../styling/toast')
const { TOAST_ICON_FONT } = await import('../../styling/toast-icons')
const { resolveGlyph } = await import('../../../theme/icon-glyph')

type Options = DorishaToastsOptions<Record<string, string>, string, string>

const theme = {
	background: '#000000',
	color: '#ffffff',
	neutral: '#808080',
	success: '#00ff00',
	secondary: '#0000ff',
	danger: '#ff0000',
}

describe('configureJellifyToasts', () => {
	const stop = configureJellifyToasts()
	const options = dorishaToasts.mock.calls[0]![1] as Options

	it('registers the icon font and returns the unsubscribe function', () => {
		expect(registerToastIconFont).toHaveBeenCalledWith(TOAST_ICON_FONT, expect.any(ArrayBuffer))
		expect(stop).toBe(unsubscribe)
	})

	it("shows toasts at the top for react-native-toast-message's 4 seconds", () => {
		expect(options.position).toBe('top')
		expect(options.duration).toBe(4000)
	})

	it('styles toasts as glass and snackbars with the theme colours', () => {
		expect(options.style(theme, 'light', undefined)).toEqual({
			background: '#000000',
			title: '#ffffff',
			message: '#808080',
			font: { icon: TOAST_ICON_FONT },
			titleSize: 14,
			messageSize: 12,
			iconSize: 24,
			cornerRadius: 22,
			glass: true,
			snackbar: true,
			shadowOpacity: undefined,
			shadowRadius: undefined,
		})
	})

	it('strengthens the shadow in dark and OLED', () => {
		expect(options.style(theme, 'dark', undefined)).toMatchObject({
			shadowOpacity: 0.5,
			shadowRadius: 16,
		})
		expect(options.style(theme, 'oled', undefined)).toMatchObject({
			shadowOpacity: 0.5,
			shadowRadius: 16,
		})
	})

	it('gives each preset its upstream icon and accent', () => {
		const presets = (options.presets as (themes: unknown) => Record<string, unknown>)({
			light: theme,
			dark: theme,
		})
		expect(presets).toEqual({
			success: {
				icon: resolveGlyph('check'),
				tint: { light: '#00ff00', dark: '#00ff00' },
			},
			info: {
				icon: resolveGlyph('information'),
				tint: { light: '#0000ff', dark: '#0000ff' },
			},
			error: {
				icon: resolveGlyph('alert'),
				tint: { light: '#ff0000', dark: '#ff0000' },
			},
		})
	})
})
