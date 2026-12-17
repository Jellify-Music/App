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
const TOAST_DARK_SHADOW_OPACITY = 0.5
const TOAST_DARK_SHADOW_RADIUS = 16

/** A tint that follows the palette's accent in both appearances. */
const tintOf = (
	themes: { light: ThemeValues; dark: ThemeValues },
	key: 'success' | 'secondary' | 'danger',
) => ({ light: themes.light[key], dark: themes.dark[key] })

/**
 * Styles the native toasts from the current Dorisha theme and keeps them in sync
 * with the user's settings, with Material Design Icons in the `success`, `info`
 * and `error` presets. Toasts are Liquid Glass on iOS 26 and later and Material 3
 * snackbars on Android. In dark and OLED, the shadow is stronger so the card stands
 * out from the dark screen behind it.
 * @returns A function that stops following the user's settings
 */
export default function configureJellifyToasts(): () => void {
	registerToastIconFont(TOAST_ICON_FONT, TOAST_ICON_FONT_DATA)

	return dorishaToasts(dorisha, {
		style: (theme, mode) => ({
			background: theme.background,
			title: theme.color,
			message: theme.neutral,
			font: { icon: TOAST_ICON_FONT },
			titleSize: TOAST_TITLE_SIZE,
			messageSize: TOAST_MESSAGE_SIZE,
			iconSize: TOAST_ICON_SIZE,
			cornerRadius: TOAST_RADIUS,
			glass: true,
			snackbar: true,
			shadowOpacity: mode === 'light' ? undefined : TOAST_DARK_SHADOW_OPACITY,
			shadowRadius: mode === 'light' ? undefined : TOAST_DARK_SHADOW_RADIUS,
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
