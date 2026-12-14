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

/** Converts a theme colour to the hex string toasts take. */
const hex = (color: ColorValue) => `#${processColor(color).toString(16).padStart(8, '0')}` as string

/** A tint that follows the palette's accent in both appearances. */
const tintOf = (themes: { light: ThemeValues; dark: ThemeValues }, key: keyof ThemeValues) => ({
	light: hex(themes.light[key] as ColorValue),
	dark: hex(themes.dark[key] as ColorValue),
})

/**
 * Styles the native toasts from the current Dorisha theme and keeps them in sync
 * with the user's settings, with Material Design Icons in the `success`, `info`
 * and `error` presets. In dark and OLED, the shadow takes the light text colour so
 * the card stands out from the dark screen behind it.
 * @returns A function that stops following the user's settings
 */
export default function configureJellifyToasts(): () => void {
	registerToastIconFont(TOAST_ICON_FONT, TOAST_ICON_FONT_DATA)

	return dorishaToasts(dorisha, {
		style: (theme, mode) => ({
			background: hex(theme.background),
			title: hex(theme.color),
			message: hex(theme.neutral),
			font: { icon: TOAST_ICON_FONT },
			titleSize: TOAST_TITLE_SIZE,
			messageSize: TOAST_MESSAGE_SIZE,
			iconSize: TOAST_ICON_SIZE,
			cornerRadius: TOAST_RADIUS,
			shadowColor: mode === 'light' ? undefined : hex(theme.color),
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
