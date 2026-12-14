import { processColor, type ColorValue } from 'nitro-ui-renderer'
import { registerToastIconFont } from 'nitro-ui-toasts'
import { dorishaToasts } from 'nitro-ui-toasts/dorisha'
import dorisha from '../../dorisha'
import { resolveGlyph } from '../../theme/icon-glyph'
import type { ThemeValues } from '../../theme/resolve'
import { TOAST_ICON_FONT, TOAST_ICONS } from './toast-icons'
import { TOAST_ICON_FONT_DATA } from './toast-icon-font.generated'

const TOAST_ICON_SIZE = 24
const TOAST_TITLE_SIZE = 14
const TOAST_MESSAGE_SIZE = 12
const TOAST_RADIUS = 22
const TOAST_VISIBILITY_TIME = 4000
const DARK_SURFACE_LIFT = 0.14

/** Converts a theme colour to the hex string toasts take. */
const hex = (color: ColorValue) => `#${processColor(color).toString(16).padStart(8, '0')}` as string

/**
 * Mixes a fraction of one theme colour into another, keeping the first colour's alpha.
 * @param base The colour to start from
 * @param mix The colour to mix in
 * @param amount How much of `mix` to use, from 0 to 1
 */
const blend = (base: ColorValue, mix: ColorValue, amount: number) => {
	const from = processColor(base) >>> 0
	const to = processColor(mix) >>> 0
	const channel = (shift: number) => {
		const a = (from >>> shift) & 0xff
		const b = (to >>> shift) & 0xff
		return Math.round(a + (b - a) * amount)
	}
	const rgba = [channel(24), channel(16), channel(8), from & 0xff]
	return `#${rgba.map((value) => value.toString(16).padStart(2, '0')).join('')}`
}

/** A tint that follows the palette's accent in both appearances. */
const tintOf = (themes: { light: ThemeValues; dark: ThemeValues }, key: keyof ThemeValues) => ({
	light: hex(themes.light[key] as ColorValue),
	dark: hex(themes.dark[key] as ColorValue),
})

/**
 * Styles the native toasts from the current Dorisha theme and keeps them in sync
 * with the user's settings, with Material Design Icons in the `success`, `info`
 * and `error` presets.
 * @returns A function that stops following the user's settings
 */
export default function configureJellifyToasts(): () => void {
	registerToastIconFont(TOAST_ICON_FONT, TOAST_ICON_FONT_DATA)

	return dorishaToasts(dorisha, {
		style: (theme, mode) => ({
			background:
				mode === 'light'
					? hex(theme.background)
					: blend(theme.background, theme.color, DARK_SURFACE_LIFT),
			title: hex(theme.color),
			message: hex(theme.neutral),
			font: { icon: TOAST_ICON_FONT },
			titleSize: TOAST_TITLE_SIZE,
			messageSize: TOAST_MESSAGE_SIZE,
			iconSize: TOAST_ICON_SIZE,
			cornerRadius: TOAST_RADIUS,
		}),
		presets: (themes) => ({
			success: { icon: resolveGlyph(TOAST_ICONS.success), tint: tintOf(themes, 'success') },
			info: { icon: resolveGlyph(TOAST_ICONS.info), tint: tintOf(themes, 'secondary') },
			error: { icon: resolveGlyph(TOAST_ICONS.error), tint: tintOf(themes, 'danger') },
		}),
		position: 'top',
		duration: TOAST_VISIBILITY_TIME,
	})
}
